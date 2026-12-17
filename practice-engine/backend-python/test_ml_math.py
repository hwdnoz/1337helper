import unittest
from unittest.mock import patch

from app import app


# Independent expected answers at the precision requested in the interface.
KEY = {
    'mse': ('17/3', 1), 'mae': ('16/3', 2), 'huber': ('8', 0),
    'binary': ('2.303', 2), 'softmax': ('0.511', 0), 'logit': ('−0.8', 1),
    'slope': ('6', 1), 'update': ('4.4', 2), 'relu': ('4', 0),
    'ridge': ('4.5', 1), 'lasso': ('2', 0), 'shrinkage': ('-3.8', 2),
    'bayes': ('1/12', 1), 'expectation': ('3', 2), 'variance': ('2.667', 0),
    'dot': ('3', 2), 'cosine': ('.6', 0), 'attention': ('2', 1),
    'precision': ('3 / 4', 1), 'f1': ('0.615', 0), 'cost': ('0.1', 2),
}


class MathTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def submit(self, question, **data):
        return self.client.post(f'/api/scenarios/math-{question}/review', json=data)

    def test_catalog_separates_math_and_systems_without_spoilers(self):
        tracks = self.client.get('/api/patterns').json['tracks']
        self.assertNotIn('math', tracks['fde'])
        self.assertNotIn('math', tracks['system-design'])
        math = tracks['machine-learning']['math']
        self.assertEqual(len(math), 7)
        ids = []
        for topic in math:
            self.assertEqual(len(topic['cases']), 3)
            for item in topic['cases']:
                ids.append(item['id'])
                self.assertEqual(len(item['options']), 3)
                self.assertFalse({'answer', 'steps', 'correct', 'explanation'} & item.keys())
        self.assertCountEqual(ids, ['math-' + key for key in KEY])

    def test_answer_keys(self):
        for slug, (value, pick) in KEY.items():
            with self.subTest(question=slug):
                response = self.submit(slug, value=value, pick=pick)
                self.assertEqual(response.status_code, 200)
                self.assertTrue(response.json['calculation'])
                self.assertTrue(response.json['reasoning'])
                self.assertTrue(response.json['solution']['explanation'])
                self.assertEqual(len(response.json['solution']['steps']), 3)
                retry = self.submit(slug, value='99', pick=(pick+1)%3).json
                self.assertFalse(retry['calculation'] or retry['reasoning'])
                self.assertIsNone(retry['solution'])

    def test_independent_feedback_and_reveal(self):
        bad_pick = self.submit('mse', value='5.667', pick=2).json
        self.assertTrue(bad_pick['calculation'])
        self.assertFalse(bad_pick['reasoning'])
        self.assertIsNone(bad_pick['solution'])
        bad_number = self.submit('mse', value='5.666', pick=1).json
        self.assertFalse(bad_number['calculation'])
        self.assertTrue(bad_number['reasoning'])
        self.assertIsNone(bad_number['solution'])
        solution = self.submit('mse', reveal=True).json['solution']
        self.assertEqual(solution['answer'], 5.667)
        self.assertEqual(solution['correct'], 1)
        quiz = self.submit('mse', value='0', pick=1, quiz=True).json
        self.assertEqual(quiz['solution'], solution)
        self.assertFalse(quiz['calculation'])

    def test_invalid_answers(self):
        for value in ['nan', 'inf', '1/0', '1/2/3', '  ', '1+1', '5e5', '1'*65, [], True, 0, None]:
            with self.subTest(value=value):
                self.assertEqual(self.submit('binary', value=value, pick=0).status_code, 400)
        for pick in [None, True, '1', -1, 3]:
            self.assertEqual(self.submit('logit', value='-0.8', pick=pick).status_code, 400)

    @patch('app.genai.Client')
    def test_coach_receives_math_context(self, gemini):
        model = gemini.return_value.__enter__.return_value.models.generate_content
        model.return_value.text = 'Which label did you observe?'
        response = self.client.post('/api/scenarios/math-binary/coach',
                                    headers={'X-Google-API-Key': 'fake'},
                                    json=dict(question='Hint?', design=dict(value='', pick=None)))
        self.assertEqual(response.status_code, 200)
        self.assertIn('Binary cross-entropy', model.call_args.kwargs['contents'])
