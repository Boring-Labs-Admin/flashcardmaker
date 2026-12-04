'use client';
import { useState, useRef, forwardRef, useImperativeHandle } from 'react';
import { useRouter } from 'next/navigation';
import { UploadCloud, FileText, X, Zap, Lock } from 'lucide-react';
import UpgradeModal from '@/components/UpgradeModal';
import { readAsDataUrl, compressImage, MAX_PAYLOAD_BYTES } from '@/lib/imageCompression';

export type InputSectionTab = 'paste' | 'upload' | 'topic';

interface InputSectionProps {
  onSubmit: (content: string | string[]) => void;
  isLoading: boolean;
  charLimit?: number;
  isPlusUser?: boolean;
  isLoggedIn?: boolean;
  onPromptSubmit?: (prompt: string) => void;
  initialTab?: InputSectionTab;
}

export interface InputSectionHandle {
  trimToLimit: () => void;
}

export interface UploadedFile {
  name: string;
  content: string;
}

type Tab = InputSectionTab;

const TOPIC_CHIPS = ['Photosynthesis', 'The French Revolution', 'Algebra basics'];

export async function readFile(file: File): Promise<UploadedFile> {
  const ext = file.name.split('.').pop()?.toLowerCase();

  if (file.type.startsWith('image/')) {
    const content = await compressImage(file);
    if (content.length > MAX_PAYLOAD_BYTES) {
      throw new Error(`"${file.name}" is too large even after compression. Try a smaller photo or crop it first.`);
    }
    return { name: file.name, content };
  }

  if (ext === 'txt') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve({ name: file.name, content: e.target?.result as string });
      reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
      reader.readAsText(file);
    });
  }

  // PDFs and Word docs can't be shrunk client-side, so enforce the limit up front.
  const content = await readAsDataUrl(file);
  if (content.length > MAX_PAYLOAD_BYTES) {
    throw new Error(`"${file.name}" is too large (max ~3MB). Try a smaller file or paste the text directly.`);
  }
  return { name: file.name, content };
}

const InputSection = forwardRef<InputSectionHandle, InputSectionProps>(
function InputSection({ onSubmit, isLoading, charLimit, isPlusUser, isLoggedIn, onPromptSubmit, initialTab }, ref) {
  const [activeTab, setActiveTab] = useState<Tab>(initialTab ?? 'paste');
  const [text, setText] = useState('');
  const [prompt, setPrompt] = useState('');
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [fileError, setFileError] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useImperativeHandle(ref, () => ({
    trimToLimit: () => {
      if (charLimit) setText(t => t.slice(0, charLimit));
    },
  }));

  const handleFiles = async (fileList: FileList) => {
    setFileError('');
    let totalBytes = files.reduce((sum, f) => sum + f.content.length, 0);
    const newFiles: UploadedFile[] = [];
    const errors: string[] = [];

    for (const file of Array.from(fileList)) {
      try {
        const uploaded = await readFile(file);
        if (totalBytes + uploaded.content.length > MAX_PAYLOAD_BYTES) {
          errors.push(`"${file.name}" was skipped — adding it would push the combined upload over the size limit. Remove a file first or upload it on its own.`);
          continue;
        }
        totalBytes += uploaded.content.length;
        newFiles.push(uploaded);
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Failed to read "${file.name}". Please try again.`);
      }
    }
    if (newFiles.length > 0) {
      setFiles(prev => [...prev, ...newFiles]);
    }
    if (errors.length > 0) {
      setFileError(errors.join(' '));
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmitFiles = () => {
    const contents = files.map(f => f.content);
    onSubmit(contents.length === 1 ? contents[0] : contents);
  };

  return (
    <>
      <div className="gen-card">
        <div className="gen-card-bar">
          <div className="gen-card-dots">
            <span style={{ background: '#ff5f57' }} />
            <span style={{ background: '#febc2e' }} />
            <span style={{ background: '#28c840' }} />
          </div>
          <span className="gen-card-tag"><Zap size={13} /> Flashcard generator</span>
        </div>

        <div className="gen-tabs">
          <button className={`gen-tab${activeTab === 'paste' ? ' active' : ''}`} onClick={() => setActiveTab('paste')}>
            Paste text
          </button>
          <button className={`gen-tab${activeTab === 'upload' ? ' active' : ''}`} onClick={() => setActiveTab('upload')}>
            Upload docs
          </button>
          <button className={`gen-tab${activeTab === 'topic' ? ' active' : ''}`} onClick={() => setActiveTab('topic')}>
            Use AI prompt <span className="gen-tab-badge">PLUS</span>
          </button>
        </div>

        {/* Paste text */}
        {activeTab === 'paste' && (
          <div className="gen-panel">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste your study notes, lecture content, or any text here..."
              disabled={isLoading}
            />
            {text.length > 0 && (
              <div style={{
                fontSize: '0.75rem',
                textAlign: 'right',
                marginTop: '0.25rem',
                color: charLimit && text.length > charLimit ? '#c00' : charLimit && text.length > charLimit * 0.8 ? '#e07b00' : undefined,
                opacity: charLimit && text.length > charLimit ? 1 : 0.5,
              }}>
                {text.length.toLocaleString()}{charLimit ? ` / ${charLimit.toLocaleString()}` : ''} characters
              </div>
            )}
            {text.trim().length > 0 && text.trim().length < 150 && (
              <p style={{ fontSize: '0.78rem', color: '#b45309', margin: '0.4rem 0 0', lineHeight: 1.4 }}>
                Add more content — paste at least a paragraph of your study notes for best results ({150 - text.trim().length} characters to go).
              </p>
            )}
            <button className="btn" style={{ marginTop: 'auto' }} onClick={() => onSubmit(text)} disabled={!text.trim() || text.trim().length < 150 || isLoading}>
              <Zap size={18} /> Generate deck
            </button>
          </div>
        )}

        {/* Upload */}
        {activeTab === 'upload' && (
          <div className="gen-panel">
            <div
              className={`upload-zone${isDragOver ? ' drag-over' : ''}`}
              onClick={() => fileRef.current?.click()}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
              }}
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
            >
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}><UploadCloud size={48} strokeWidth={1.75} /></div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                {files.length === 0 ? 'Click or drag files here' : 'Add more files'}
              </div>
              <div style={{ fontSize: '0.875rem', opacity: 0.7 }}>TXT • PDF • DOCX • Images — multiple files OK</div>
              <input
                ref={fileRef}
                type="file"
                accept=".txt,.pdf,.doc,.docx,image/*"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => {
                  if (e.target.files?.length) handleFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </div>
            {fileError && <div style={{ color: '#c00', fontSize: '0.85rem', marginTop: '0.5rem' }}>{fileError}</div>}
            {files.length > 0 && (
              <div className="file-list">
                {files.map((f, i) => (
                  <div key={i} className="file-item">
                    <span className="file-name"><FileText size={14} style={{ flexShrink: 0 }} /> {f.name}</span>
                    <button className="file-remove" onClick={(e) => { e.stopPropagation(); removeFile(i); }} title="Remove"><X size={13} /></button>
                  </div>
                ))}
              </div>
            )}
            {files.length > 0 && (
              <button className="btn" style={{ marginTop: 'auto' }} onClick={handleSubmitFiles} disabled={isLoading}>
                <Zap size={18} /> Generate deck
              </button>
            )}
          </div>
        )}

        {/* Topic — Plus only */}
        {activeTab === 'topic' && (
          <div className="gen-panel">
            {isPlusUser ? (
              <>
                <div className="gen-chips">
                  {TOPIC_CHIPS.map(chip => (
                    <button key={chip} type="button" className="gen-chip" onClick={() => setPrompt(chip)}>{chip}</button>
                  ))}
                </div>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g. The causes of World War 1, Photosynthesis for A-level Biology, JavaScript promises..."
                  disabled={isLoading}
                />
                <button
                  className="btn"
                  style={{ marginTop: 'auto' }}
                  onClick={() => onPromptSubmit?.(prompt)}
                  disabled={!prompt.trim() || isLoading}
                >
                  <Zap size={18} /> Generate deck
                </button>
              </>
            ) : (
              <>
                <div className="gen-chips">
                  {TOPIC_CHIPS.map(chip => (
                    <button key={chip} type="button" className="gen-chip" disabled style={{ opacity: 0.5, cursor: 'not-allowed' }}>{chip}</button>
                  ))}
                </div>
                <textarea
                  disabled
                  placeholder="e.g. The causes of World War 1, Photosynthesis for A-level Biology, JavaScript promises..."
                  style={{ cursor: 'not-allowed', background: '#F5F7FB', opacity: 0.6 }}
                />
                {/* Replaces Generate: visitors go to sign-up, free accounts see the Plus plans. */}
                <button
                  className="btn"
                  style={{ marginTop: 'auto' }}
                  onClick={() => isLoggedIn ? setShowUpgradeModal(true) : router.push('/login?mode=signup')}
                >
                  <Lock size={18} /> Sign up to Plus to unlock this feature
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <UpgradeModal isOpen={showUpgradeModal} onClose={() => setShowUpgradeModal(false)} />
    </>
  );
});

InputSection.displayName = 'InputSection';
export default InputSection;
