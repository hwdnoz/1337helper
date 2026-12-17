import unittest
from unittest.mock import patch

from app import app
from catalog import BY_CASE


class PracticeTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def submit(self, slug, size, picks=(0, 0), surge=False):
        response = self.client.post(f'/api/scenarios/{slug}/review',
                                    json=dict(size=size, picks=picks, surge=surge))
        self.assertEqual(response.status_code, 200)
        return response.json

    def test_catalog(self):
        tracks = self.client.get('/api/patterns').json['tracks']
        self.assertEqual(set(tracks), {'system-design', 'machine-learning', 'fde'})
        self.assertEqual(len(BY_CASE), 63)
        for track in tracks.values():
            self.assertEqual(len(track['patterns']), 7)
            for pattern in track['patterns']:
                self.assertEqual(len(pattern['cases']), 3)
                self.assertEqual(len(pattern['steps']), 3)
                for case in pattern['cases']:
                    self.assertNotIn('targets', case)
                    self.assertNotIn('followup', case)

    def test_every_case_is_solvable_and_has_feedback(self):
        for slug, (pattern, case, rules, _) in BY_CASE.items():
            with self.subTest(slug=slug):
                sizes = pattern['sizing']
                for surge in ([False] if 'metric' in case or pattern['id']=='ann' else [False, True]):
                    successful = []
                    for size in sizes.get('values', (sizes['min'], sizes['max'])):
                        report = self.submit(slug, size, case['targets'], surge)
                        self.assertTrue(all(c['fits'] for c in report['checks']))
                        self.assertTrue(report['followup'])
                        successful.append(report['capacity']['fits'])
                    self.assertTrue(any(successful))
                other = [1-i for i in case['targets']]
                self.assertFalse(any(x['fits'] for x in self.submit(slug, sizes['initial'], other)['checks']))

    def test_math(self):
        self.assertEqual(self.submit('short-links', 90)['capacity']['used'], 2000)
        self.assertFalse(self.submit('short-links', 90, surge=True)['capacity']['fits'])
        self.assertEqual(self.submit('random-logouts', 11)['capacity']['available'], 15000)
        self.assertEqual(self.submit('telemetry', 10)['capacity']['used'], 9000)
        self.assertEqual(self.submit('first-thousand', 6)['capacity']['used'], 6)
        self.assertEqual(self.submit('million', 5860)['capacity']['used'], 5860)
        self.assertFalse(self.submit('handbook', 4)['capacity']['fits'])
        self.assertTrue(self.submit('handbook', 5)['capacity']['fits'])
        self.assertFalse(self.submit('recall', 40)['capacity']['fits'])
        self.assertTrue(self.submit('recall', 80)['capacity']['fits'])
        self.assertFalse(self.submit('recall', 160)['capacity']['fits'])

    def test_release_decisions(self):
        # The target is met in go-live, but a critical incident must block expansion.
        self.assertFalse(self.submit('go-live', 1, [1,0,0])['capacity']['fits'])
        self.assertTrue(self.submit('go-live', 0, [1,0,0])['capacity']['fits'])
        self.assertTrue(self.submit('next-region', 1, [1,1,0])['capacity']['fits'])
        self.assertFalse(self.submit('containment', 1, [0,0,0])['capacity']['fits'])

    def test_bad_requests(self):
        for data in [None, {}, 1, dict(size=True, picks=[0,0], surge=False),
                     dict(size=80, picks=[-1,0], surge=False), dict(size=120, picks=[1,0], surge=True)]:
            self.assertEqual(self.client.post('/api/scenarios/short-links/review',json=data).status_code,400)
        self.assertEqual(self.client.post('/api/scenarios/unknown/review',json={}).status_code,404)

    @patch('app.genai.Client')
    def test_coach(self, gemini):
        url = '/api/scenarios/go-live/coach'
        data = dict(question='Can we release?', design=dict(size=0, picks=[1,0,0], surge=False))
        self.assertEqual(self.client.post(url, json=data).status_code,400)
        gemini.assert_not_called()
        model = gemini.return_value.__enter__.return_value.models.generate_content
        model.return_value.text = 'Investigate the incident first.'
        headers = {'X-Google-API-Key': 'test-only'}
        response = self.client.post(url, json=data, headers=headers)
        self.assertEqual(response.json['answer'], model.return_value.text)
        self.assertIn('Hold expansion',model.call_args.kwargs['contents'])
        self.assertNotIn('test-only',model.call_args.kwargs['contents'])
        model.side_effect = RuntimeError('test-only')
        response = self.client.post(url, json=data, headers=headers)
        self.assertEqual(response.status_code,502)
        self.assertNotIn('test-only',response.json['error'])
