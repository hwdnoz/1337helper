export default function AdminControls({ currentModel, availableModels, prompts, onModelChange, onPromptSelect }) {
  const formatName = name => name.replaceAll('_', ' ')
  return (
    <section className="admin-section admin-config" aria-labelledby="settings-title">
      <h2 id="settings-title">Model and behavior</h2>
      <p className="admin-description">Choose how the assistant generates responses. These settings reset when the backend restarts.</p>
      <div className="admin-setting">
        <div><label htmlFor="admin-model"><strong>Gemini model</strong></label><p>Used for solutions, test cases, edits, and coaching.</p></div>
        <select id="admin-model" disabled={!currentModel} value={currentModel} onChange={event => onModelChange(event.target.value)}>
          {!currentModel && <option value="">Unavailable</option>}
          {currentModel && !availableModels.includes(currentModel) && <option value={currentModel}>{currentModel}</option>}
          {availableModels.map(model => <option key={model} value={model}>{model}</option>)}
        </select>
      </div>
      <div className="admin-prompt-list">
        <strong>Prompt templates</strong><p>Edit the instructions used for generation. Edits last until the backend restarts.</p>
        <div className="admin-prompt-buttons">{prompts.map(prompt => <button type="button" className="secondary" key={prompt.name} onClick={() => onPromptSelect(prompt.name)}>{formatName(prompt.name)}{prompt.is_edited ? ' · edited' : ''}</button>)}</div>
      </div>
    </section>
  )
}
