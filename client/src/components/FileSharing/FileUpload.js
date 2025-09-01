import React, { useState } from 'react';
import { storage } from '../../firebase/firebaseConfig';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

const MAX_SIZE_MB = 10;
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/gif'];

const FileUpload = ({ roomId, user, onUpload }) => {
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [url, setUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleFileChange = (e) => {
    setError('');
    setUrl('');
    const f = e.target.files[0];
    if (!f) return;
    if (!ALLOWED_TYPES.includes(f.type)) {
      setError('Sadece PDF ve resim dosyaları yüklenebilir.');
      return;
    }
    if (f.size > MAX_SIZE_MB * 1024 * 1024) {
      setError('Dosya boyutu 10MB sınırını aşamaz.');
      return;
    }
    setFile(f);
  };

  const handleUpload = () => {
    if (!file) return;
    setUploading(true);
    setError('');
    const storageRef = ref(storage, `rooms/${roomId}/${Date.now()}_${file.name}`);
    const uploadTask = uploadBytesResumable(storageRef, file);
    uploadTask.on('state_changed',
      (snapshot) => {
        setProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
      },
      (err) => {
        setError('Yükleme hatası: ' + err.message);
        setUploading(false);
      },
      async () => {
        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
        setUrl(downloadURL);
        setUploading(false);
        setProgress(0);
        setFile(null);
        if (onUpload) onUpload(downloadURL, file);
      }
    );
  };

  return (
    <div className="file-upload-container">
      <input type="file" onChange={handleFileChange} accept={ALLOWED_TYPES.join(',')} disabled={uploading} />
      <button onClick={handleUpload} disabled={!file || uploading}>Yükle</button>
      {uploading && <div className="progress-bar"><div style={{ width: `${progress}%` }} /></div>}
      {error && <div className="error">{error}</div>}
      {url && <div className="success">Dosya yüklendi: <a href={url} target="_blank" rel="noopener noreferrer">İndir</a></div>}
      <style>{`
        .file-upload-container { display: flex; flex-direction: column; align-items: center; max-width: 400px; margin: 1rem auto; }
        input[type='file'] { margin-bottom: 0.5rem; }
        button { padding: 0.5rem 1rem; background: #1976d2; color: #fff; border: none; border-radius: 4px; font-size: 1rem; cursor: pointer; margin-bottom: 0.5rem; }
        button:disabled { background: #90caf9; }
        .progress-bar { width: 100%; height: 8px; background: #eee; border-radius: 4px; margin-bottom: 0.5rem; }
        .progress-bar > div { height: 100%; background: #1976d2; border-radius: 4px; transition: width 0.3s; }
        .error { color: #d32f2f; margin-top: 0.5rem; text-align: center; }
        .success { color: #388e3c; margin-top: 0.5rem; text-align: center; }
        a { color: #1976d2; text-decoration: underline; }
        @media (max-width: 600px) { .file-upload-container { max-width: 100%; } }
      `}</style>
    </div>
  );
};

export default FileUpload; 