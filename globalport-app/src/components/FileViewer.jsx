import { useState } from 'react';
import { api } from '../lib/api.js';

/* Opens an uploaded resume or proof document inside the page. */
export function FileViewer({ file, text, label }) {
  const [shown, setShown] = useState(null);
  if (!file && !text) return null;
  const open = async () => {
    const blob = file ? await api.loadFile(file.id) : null;
    setShown({ url: blob ? URL.createObjectURL(blob) : '', image: blob?.type.startsWith('image/'), pdf: blob?.type === 'application/pdf' });
  };
  const close = () => { if (shown.url) URL.revokeObjectURL(shown.url); setShown(null); };
  return (
    <>
      <button type="button" className="btn-ghost gp-btn" onClick={open}>👁 {label}</button>
      {shown && (
        <div className="gp-modal" role="dialog" aria-label={label} onClick={e => e.target === e.currentTarget && close()}>
          <div className="gp-sheet pop-in">
            <div className="gp-head">
              <h3>{file?.name || label}</h3>
              <span style={{ display: 'flex', gap: 8 }}>
                {shown.url && <a className="btn-primary gp-btn" style={{ textDecoration: 'none' }} href={shown.url} download={file.name}>⬇ Download</a>}
                <button type="button" className="btn-ghost gp-btn" onClick={close}>Close</button>
              </span>
            </div>
            {shown.image && <img src={shown.url} alt={file.name} style={{ maxWidth: '100%', borderRadius: 12 }} />}
            {shown.pdf && <iframe src={shown.url} title={file.name} style={{ width: '100%', height: '55vh', border: 0, borderRadius: 12, background: '#fff' }} />}
            {!shown.image && text && <pre className="gp-pre">{text}</pre>}
            {!shown.url && !text && <p className="gp-muted">This file is not stored in this browser.</p>}
          </div>
        </div>
      )}
    </>
  );
}
