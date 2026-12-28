export default function Editor({ kod, onKodDegistir, dosyaAdi }) {
    return (
        <div className="editor-container">
            <div className="editor-tab">
                <span>{dosyaAdi}</span>
            </div>
            <textarea
            id="code-editor"
            className="code-editor"
            value={kod}
            onChange={(e) => onKodDegistir(e.target.value)}
            spellCheck={false}
            />
        </div>
    )
}