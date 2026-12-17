import { useState } from 'react'
import CodeMirror, { EditorView } from '@uiw/react-codemirror'
import { python } from '@codemirror/lang-python'
import { vim } from '@replit/codemirror-vim'

const pythonMode = [python(), EditorView.lineWrapping]
const vimMode = [vim(), ...pythonMode]

export default function CodeEditorPanel({ editor, code, onChange, busy }) {
  const [vimEnabled, setVimEnabled] = useState(false)
  return (
    <div className="runner-editor">
      <div className="runner-editor-bar">
        <span>Python</span>
        <button className="secondary" aria-pressed={vimEnabled} onClick={() => setVimEnabled(!vimEnabled)}>
          Vim {vimEnabled ? 'on' : 'off'}
        </button>
      </div>
      <CodeMirror ref={editor} value={code} onChange={onChange} extensions={vimEnabled ? vimMode : pythonMode}
        theme="dark" height="100%" readOnly={busy} editable={!busy}
        placeholder="Write or paste Python here" />
    </div>
  )
}
