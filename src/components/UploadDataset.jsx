import { useRef, useState } from 'react'
import {
  ArrowRight,
  CircleAlert,
  CloudUpload,
  Database,
  Disc3,
  FileCheck2,
  Info,
  Music2,
  UploadCloud,
  Users,
  Zap,
} from 'lucide-react'
import { uploadSpotifyCsv } from './api/uploadApi'
// If UploadDataset.jsx is inside src/components, change the import above
// to: import { uploadSpotifyCsv } from '../api/uploadApi'

const DATASETS = [
  {
    key: 'artists',
    title: 'Artists',
    filename: 'artists.csv',
    desc: 'Thông tin nghệ sĩ, độ phổ biến, followers, genre',
    icon: Users,
  },
  {
    key: 'track',
    title: 'Tracks',
    filename: 'track.csv',
    desc: 'Track ID và mức độ phổ biến',
    icon: Music2,
  },
  {
    key: 'albums',
    title: 'Albums',
    filename: 'albums.csv',
    desc: 'Album, năm phát hành, nghệ sĩ và label',
    icon: Disc3,
  },
]

function Panel({ children, className = '', ...props }) {
  return <section className={`panel ${className}`} {...props}>{children}</section>
}

function Tag({ children, tone = 'green' }) {
  return <span className={`tag tag-${tone}`}>{children}</span>
}

export default function UploadDataset({ notify = () => {} }) {
  const [files, setFiles] = useState({ artists: null, track: null, albums: null })
  const [uploading, setUploading] = useState(false)
  const [uploaded, setUploaded] = useState({})
  const [uploadError, setUploadError] = useState('')
  const [batchId, setBatchId] = useState('')
  const batchIdRef = useRef('')
  const busyRef = useRef(false)

  const ready = DATASETS.every((item) => files[item.key]?.name === item.filename)
  const completed = DATASETS.filter((item) => Boolean(uploaded[item.key])).length

  function fileChanged(key, event) {
    if (busyRef.current) return
    const file = event.target.files?.[0] || null
    const expected = DATASETS.find((item) => item.key === key)?.filename

    if (file && file.name !== expected) {
      notify(`Vui lòng chọn đúng file ${expected}`, 'error')
      setUploadError(`Vui lòng chọn đúng file ${expected}`)
      event.target.value = ''
      return
    }

    setFiles((previous) => ({ ...previous, [key]: file }))
    // A changed file starts a new batch; never mix previous successful files.
    setUploaded({})
    batchIdRef.current = ''
    setBatchId('')
    setUploadError('')
  }

  async function handleUpload() {
    if (!ready || busyRef.current || completed === 3) return

    busyRef.current = true
    setUploading(true)
    setUploadError('')

    // Exactly ONE batch ID for the whole 3-file upload.
    // A retry of an incomplete upload reuses this ID.
    const currentBatchId = batchIdRef.current || crypto.randomUUID()
    batchIdRef.current = currentBatchId
    setBatchId(currentBatchId)

    console.log('[UploadDataset] Batch ID:', currentBatchId)

    try {
      for (const item of DATASETS) {
        if (uploaded[item.key]) continue

        notify(`Đang upload ${item.filename} lên S3...`, 'info')
        console.log('[UploadDataset] Calling uploadSpotifyCsv', {
          dataset: item.key,
          filename: files[item.key]?.name,
          batchId: currentBatchId,
        })

        // IMPORTANT: must pass all THREE arguments.
        const result = await uploadSpotifyCsv(
          files[item.key],
          item.key,
          currentBatchId
        )

        setUploaded((previous) => ({ ...previous, [item.key]: result }))
      }
      notify('Đã upload đủ 3 CSV cùng batchId lên S3 Raw. Chờ TV2 xử lý ETL.', 'success')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Upload thất bại.'
      setUploadError(message)
      notify(message, 'error')
    } finally {
      busyRef.current = false
      setUploading(false)
    }
  }

  return (
    <>
      <div className="page-intro">
        <div className="eyebrow">INGESTION LAYER</div>
        <h1>Upload your <span className="accent">dataset.</span></h1>
        <p>Chọn đủ ba file CSV Spotify để upload trực tiếp lên S3 Raw qua API Gateway và Lambda Presigned URL.</p>
      </div>

      <div className="upload-note">
        <Info size={18} />
        <span><b>AWS upload:</b> Chỉ Admin được upload. Ba CSV của cùng một lần upload sử dụng một batchId; TV2 sẽ thực hiện ETL sau.</span>
      </div>

      <div className="upload-grid">
        {DATASETS.map((item) => {
          const Icon = item.icon
          const file = files[item.key]
          const done = Boolean(uploaded[item.key])
          return (
            <label key={item.key} className={`upload-card ${file ? 'selected' : ''}`}>
              <div className="upload-top">
                <span className="upload-symbol"><Icon size={23} /></span>
                <Tag tone={done || file ? 'green' : 'muted'}>
                  {done ? 'Uploaded' : file ? 'Selected' : 'CSV file'}
                </Tag>
              </div>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
              <div className="file-target">
                <UploadCloud size={21} />
                <strong>{file ? file.name : item.filename}</strong>
                <small>
                  {file
                    ? `${(file.size / 1024 / 1024).toFixed(2)} MB · Click to replace`
                    : 'Click to select CSV file'}
                </small>
              </div>
              <input
                type="file"
                accept=".csv,text/csv"
                disabled={uploading}
                onChange={(event) => fileChanged(item.key, event)}
              />
            </label>
          )
        })}
      </div>

      <Panel className="upload-summary">
        <div>
          <div className="eyebrow">DATASET READINESS</div>
          <h3>
            {completed === 3
              ? 'Đã upload đủ 3 file'
              : ready
                ? 'Đã chọn đủ 3 file'
                : 'Đang chờ dữ liệu đầu vào'}
          </h3>
          <p>
            {DATASETS.filter((item) => Boolean(files[item.key])).length}/3 file CSV đã chọn · {completed}/3 file đã upload lên S3.{' '}
            {completed === 3
              ? 'Đang chờ TV2 xử lý ETL.'
              : ready
                ? 'Có thể bắt đầu gửi dữ liệu lên S3 Raw.'
                : 'Vui lòng chọn đủ ba file đúng tên.'}
          </p>
        </div>
        <button
          className="primary-btn"
          disabled={!ready || uploading || completed === 3}
          onClick={handleUpload}
        >
          <CloudUpload size={18} />
          {uploading
            ? 'Đang upload lên S3...'
            : completed === 3
              ? 'Upload hoàn tất'
              : completed > 0
                ? 'Retry upload'
                : 'Upload to S3'}
        </button>
      </Panel>

      {batchId && (
        <div className="upload-note" style={{ marginTop: 16, overflowWrap: 'anywhere' }}>
          <Info size={18} />
          <span><b>Batch ID:</b> {batchId} · <b>S3:</b> raw/{batchId}/</span>
        </div>
      )}
      {uploadError && (
        <div className="upload-note" role="alert" style={{ color: '#ffb4b4', marginTop: 16 }}>
          <CircleAlert size={18} />
          <span>{uploadError}</span>
        </div>
      )}
      <div className="instruction-row">
        <span><FileCheck2 size={17} /> Validate CSV</span>
        <ArrowRight size={15} />
        <span><Database size={17} /> S3 Raw</span>
        <ArrowRight size={15} />
        <span><Zap size={17} /> SQS & Lambda ETL</span>
      </div>
    </>
  )
}
