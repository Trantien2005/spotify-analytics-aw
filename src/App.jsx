import { uploadSpotifyCsv } from "./api/uploadApi";
import { useMemo, useRef, useState } from "react";
import { Bar, Line, Doughnut } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, Filler, Tooltip, Legend
} from 'chart.js'
import {
  Activity, ArrowRight, BarChart3, Bell, Check, ChevronDown, CloudUpload,
  Database, FileCheck2, FileSpreadsheet, Headphones, LayoutDashboard, LockKeyhole,
  Menu, Music2, PlayCircle, Search, ShieldCheck, Sparkles, TrendingUp,
  UploadCloud, Users, WandSparkles, X, Zap, Disc3, CalendarDays, Info,
  Download, Layers3, Cpu, CircleCheck, CircleAlert
} from 'lucide-react'
import './App.css'

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Filler, Tooltip, Legend)

const DATA = {
  artists: 37012,
  tracks: 438938,
  albumRows: 438973,
  avgPopularity: 67.8,
}
const metricNumber = v => new Intl.NumberFormat('en-US').format(v)
const palette = { green:'#1ed760', purple:'#a78bfa', blue:'#38bdf8', orange:'#fbba55', light:'#f4fff9' }
const chartBase = {
  responsive:true, maintainAspectRatio:false,
  plugins: {
    legend:{ display:false },
    tooltip:{ backgroundColor:'#222c29', titleColor:'#fff', bodyColor:'#dcebe3', padding:12, displayColors:false, cornerRadius:10 }
  },
  scales:{
    x:{ grid:{display:false}, ticks:{ color:'#81928a', font:{family:'Inter, sans-serif',size:11} }, border:{display:false} },
    y:{ beginAtZero:true, grid:{color:'rgba(255,255,255,.075)'}, ticks:{color:'#81928a',font:{size:11}}, border:{display:false} }
  }
}
const barData = {
  labels:['Artist A','Artist B','Artist C','Artist D','Artist E','Artist F'],
  datasets:[{data:[84,77,90,71,80,73], backgroundColor:['#1ed760','#38d581','#32dd77','#16ba5e','#28d875','#119951'],borderRadius:9,barPercentage:.65,categoryPercentage:.73}]
}
const lineData = {
  labels:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug'],
  datasets:[{data:[42,56,50,68,61,84,78,90],borderColor:palette.purple,
    backgroundColor:'rgba(167,139,250,.13)',fill:true,borderWidth:3,tension:.4,pointRadius:4,pointHoverRadius:7,pointBackgroundColor:palette.purple}]
}
const releaseData = {
  labels:['2020','2021','2022','2023','2024','2025'],
  datasets:[{data:[36,47,53,65,72,83],backgroundColor:'rgba(56,189,248,.76)',borderRadius:7,barPercentage:.6}]
}
const genreData = {
  labels:['Pop','Rock','Hip-hop','Electronic','Other'],
  datasets:[{data:[32,24,18,14,12],backgroundColor:['#1ed760','#a78bfa','#38bdf8','#fbba55','#536860'],borderWidth:0,hoverOffset:5}]
}
const aiCards=[
  {icon:TrendingUp,tone:'green',tag:'POPULARITY',title:'Độ phổ biến nghệ sĩ',body:'Theo dữ liệu mô phỏng, một số nghệ sĩ nổi bật có điểm popularity cao hơn phần còn lại. Khi có dữ liệu thật, hệ thống sẽ giải thích các KPI từ Athena.'},
  {icon:Disc3,tone:'purple',tag:'ALBUM ANALYSIS',title:'Phân tích album',body:'AI có thể tóm tắt phân bố album theo năm phát hành, hãng thu âm và chỉ số popularity mà không suy đoán hành vi nghe của người dùng.'},
  {icon:Sparkles,tone:'blue',tag:'AI SUMMARY',title:'Tóm tắt dữ liệu',body:'Amazon Bedrock sẽ nhận kết quả tổng hợp từ Analytics Worker để tạo nhận xét ngắn gọn, có thể đọc trực tiếp trên Dashboard.'}
]
const NAV=[
  {id:'dashboard',label:'Dashboard',icon:LayoutDashboard},
  {id:'upload',label:'Upload Dataset',icon:CloudUpload},
  {id:'insights',label:'AI Insights',icon:Sparkles},
]
function Panel({children,className='',...props}){return <section className={`panel ${className}`} {...props}>{children}</section>}
function Tag({children,tone='green'}){return <span className={`tag tag-${tone}`}>{children}</span>}
function ChartHeading({eyebrow,title,desc,icon:Icon,tone='green'}){return <div className="chart-heading"><div><div className="eyebrow">{eyebrow}</div><h3>{title}</h3><p>{desc}</p></div><div className={`chart-icon icon-${tone}`}><Icon size={20}/></div></div>}

function Dashboard({goto,isAdmin}){
  return <>
    <div className="hero"><div className="hero-copy"><div className="hero-kicker"><span className="pulse-dot"/> AWS SERVERLESS ANALYTICS <span className="small-divider"/> FRONTEND DEMO</div><h1>Biến dữ liệu âm nhạc thành <em>insights.</em></h1><p>Khám phá danh mục Spotify qua dữ liệu trực quan, quy trình ETL và AI Insights — tất cả trên một dashboard.</p><div className="hero-actions">{isAdmin&&<button className="primary-btn" onClick={()=>goto('upload')}><UploadCloud size={17}/> Upload dataset <ArrowRight size={16}/></button>}<button className="ghost-btn" onClick={()=>goto('insights')}><WandSparkles size={17}/> Explore AI Insights</button></div></div><div className="hero-art" aria-hidden="true"><div className="vinyl"><div className="vinyl-inner"><Music2 size={28}/></div></div><div className="floating-note note-one">♪</div><div className="floating-note note-two">♫</div><div className="orbit orbit-1"/><div className="orbit orbit-2"/></div></div>
    <div className="section-bar"><div><span className="section-label">OVERVIEW</span><h2>Music catalog at a glance</h2></div><Tag tone="muted"><Info size={12}/> Sample dataset</Tag></div>
    <div className="metrics">
      <div className="metric"><span className="metric-icon green"><Users size={21}/></span><div className="metric-content"><span>Artists</span><strong>{metricNumber(DATA.artists)}</strong><small><span className="status-dot"/> Catalog records</small></div><div className="metric-glow green"/></div>
      <div className="metric"><span className="metric-icon purple"><Music2 size={21}/></span><div className="metric-content"><span>Tracks</span><strong>{metricNumber(DATA.tracks)}</strong><small><span className="status-dot"/> Catalog records</small></div><div className="metric-glow purple"/></div>
      <div className="metric"><span className="metric-icon blue"><Disc3 size={21}/></span><div className="metric-content"><span>Album rows</span><strong>{metricNumber(DATA.albumRows)}</strong><small><span className="status-dot"/> Source CSV rows</small></div><div className="metric-glow blue"/></div>
      <div className="metric"><span className="metric-icon orange"><Activity size={21}/></span><div className="metric-content"><span>Popularity</span><strong>{DATA.avgPopularity}<span className="metric-unit"> / 100</span></strong><small>Illustrative average</small></div><div className="metric-glow orange"/></div>
    </div>
    <div className="charts-grid">
      <Panel><ChartHeading eyebrow="POPULARITY" title="Top artists" desc="Điểm popularity của nghệ sĩ · dữ liệu demo" icon={BarChart3}/><div className="chart-area"><Bar data={barData} options={{...chartBase,scales:{...chartBase.scales,y:{...chartBase.scales.y,max:100}}}}/></div></Panel>
      <Panel><ChartHeading eyebrow="TRENDS" title="Popularity overview" desc="Xu hướng minh họa · không phải lượt nghe thực tế" icon={Activity} tone="purple"/><div className="chart-area"><Line data={lineData} options={{...chartBase,scales:{...chartBase.scales,y:{...chartBase.scales.y,max:100}}}}/></div></Panel>
    </div>
    <div className="lower-grid">
      <Panel><ChartHeading eyebrow="CATALOG" title="Release-year trend" desc="Dữ liệu phát hành minh họa" icon={CalendarDays} tone="blue"/><div className="chart-area mini-chart"><Bar data={releaseData} options={{...chartBase}}/></div></Panel>
      <Panel><ChartHeading eyebrow="DISTRIBUTION" title="Genre overview" desc="Ví dụ phân bố thể loại" icon={Disc3} tone="purple"/><div className="donut-wrap"><div className="donut"><Doughnut data={genreData} options={{responsive:true,maintainAspectRatio:false,cutout:'74%',plugins:{legend:{display:false},tooltip:{backgroundColor:'#222c29',padding:10}}}}/></div><div className="legend">{genreData.labels.map((name,i)=><div key={name}><span style={{backgroundColor:genreData.datasets[0].backgroundColor[i]}}/>{name}<b>{genreData.datasets[0].data[i]}%</b></div>)}</div></div></Panel>
    </div>
    <div className="lower-grid bottom-grid"><Panel className="pipeline"><ChartHeading eyebrow="WORKFLOW" title="AWS data pipeline" desc="Luồng xử lý đã thiết kế · chưa kết nối AWS" icon={Zap}/><div className="pipeline-steps"><span><Database size={15}/> S3 Raw</span><ArrowRight size={15}/><span><Cpu size={15}/> Lambda ETL</span><ArrowRight size={15}/><span><BarChart3 size={15}/> Athena</span><ArrowRight size={15}/><span><Sparkles size={15}/> Insights</span></div></Panel><Panel className="status-panel"><ChartHeading eyebrow="PROJECT STATUS" title="Frontend preview" desc="Giai đoạn phát triển trên máy cá nhân" icon={ShieldCheck} tone="blue"/><div className="notice"><Info size={17}/><span>React + Chart.js đang chạy local, Cognito đã kết nối. API Gateway và dữ liệu AWS <b>chưa kết nối</b>.</span></div></Panel></div>
  </>
}

function Upload({notify}){
  const [files,setFiles]=useState({artists:null,track:null,albums:null})
  const [uploading,setUploading]=useState(false)
  const [uploaded,setUploaded]=useState({})
  const [uploadError,setUploadError]=useState('')
  const [batchId,setBatchId]=useState('')
  const batchIdRef=useRef('')
  const specs=[
    {key:'artists',title:'Artists',filename:'artists.csv',desc:'Thông tin nghệ sĩ, độ phổ biến, followers, genre',icon:Users},
    {key:'track',title:'Tracks',filename:'track.csv',desc:'Track ID và mức độ phổ biến',icon:Music2},
    {key:'albums',title:'Albums',filename:'albums.csv',desc:'Album, năm phát hành, nghệ sĩ và label',icon:Disc3}
  ]
  const ready=specs.every(s=>files[s.key]?.name===s.filename)
  const completed=specs.filter(s=>uploaded[s.key]).length

  function fileChanged(key,event){
    const file=event.target.files?.[0]||null
    const expected=specs.find(s=>s.key===key)?.filename
    if(file && file.name!==expected){
      notify(`Vui lòng chọn đúng file ${expected}`,'error')
      event.target.value=''
      return
    }
    // Changing any CSV means starting a new batch. Do not mix
    // already-uploaded files from the previous batch.
    setFiles(prev=>({...prev,[key]:file}))
    setUploaded({})
    batchIdRef.current=''
    setBatchId('')
    setUploadError('')
  }

  async function handleUpload(){
    if(!ready||uploading||completed===3)return
    setUploading(true)
    setUploadError('')
    // Create one UUID per upload batch. Retry uses the same ID.
    // Never generate a new UUID separately for each CSV file.
    const currentBatchId = batchIdRef.current || crypto.randomUUID()
    batchIdRef.current = currentBatchId
    setBatchId(currentBatchId)
    console.log('[App.jsx] Current batchId:', currentBatchId)

    try{
      if (typeof currentBatchId !== 'string' || currentBatchId.length !== 36) {
        throw new Error('App.jsx không tạo được batchId hợp lệ.')
      }
      for(const spec of specs){
        if(uploaded[spec.key])continue
        notify(`Đang upload ${spec.filename} lên S3...`,'info')
        console.log('[App.jsx] Calling uploadSpotifyCsv:', {
          dataset: spec.key,
          filename: files[spec.key]?.name,
          batchId: currentBatchId,
        })
        const result = await uploadSpotifyCsv(
          files[spec.key],
          spec.key,
          currentBatchId
        )
        setUploaded(prev=>({...prev,[spec.key]:result}))
      }
      notify('Đã upload đủ 3 file cùng batchId lên S3 Raw. ETL sẽ do TV2 xử lý.','success')
    }catch(error){
      const message=error instanceof Error?error.message:'Upload thất bại.'
      setUploadError(message)
      notify(message,'error')
    }finally{
      setUploading(false)
    }
  }

  return <>
    <div className="page-intro"><div className="eyebrow">INGESTION LAYER</div><h1>Upload your <span className="accent">dataset.</span></h1><p>Chọn đủ ba file CSV Spotify để upload trực tiếp lên S3 Raw qua API Gateway và Lambda Presigned URL.</p></div>
    <div className="upload-note"><Info size={18}/><span><b>AWS upload:</b> Chỉ Admin được upload. Các file được gửi trực tiếp lên Amazon S3; quá trình ETL và trạng thái dataset sẽ được TV2 tích hợp sau.</span></div>
    <div className="upload-grid">{specs.map(s=>{
      const Icon=s.icon
      const file=files[s.key]
      const done=Boolean(uploaded[s.key])
      return <label key={s.key} className={`upload-card ${file?'selected':''}`}>
        <div className="upload-top"><span className="upload-symbol"><Icon size={23}/></span><Tag tone={done?'green':file?'green':'muted'}>{done?'Uploaded':file?'Selected':'CSV file'}</Tag></div>
        <h3>{s.title}</h3><p>{s.desc}</p>
        <div className="file-target"><UploadCloud size={21}/><strong>{file?file.name:s.filename}</strong><small>{file?`${(file.size/1024/1024).toFixed(2)} MB · Click to replace`:'Click to select CSV file'}</small></div>
        <input type="file" accept=".csv,text/csv" disabled={uploading} onChange={e=>fileChanged(s.key,e)}/>
      </label>
    })}</div>
    <Panel className="upload-summary"><div><div className="eyebrow">DATASET READINESS</div><h3>{completed===3?'Đã upload đủ 3 file':ready?'Đã chọn đủ 3 file':'Đang chờ dữ liệu đầu vào'}</h3><p>{specs.filter(s=>Boolean(files[s.key])).length}/3 file CSV đã chọn · {completed}/3 file đã upload lên S3. {completed===3?'Đang chờ TV2 xử lý ETL.':ready?'Có thể bắt đầu gửi dữ liệu lên S3 Raw.':'Vui lòng chọn đủ ba file đúng tên.'}</p></div><button className="primary-btn" disabled={!ready||uploading||completed===3} onClick={handleUpload}><CloudUpload size={18}/>{uploading?'Đang upload lên S3...':completed===3?'Upload hoàn tất':'Upload to S3'}</button></Panel>
    {batchId&&<div className="upload-note" style={{marginTop:16,overflowWrap:'anywhere'}}><Info size={18}/><span><b>Batch ID:</b> {batchId} · <b>S3:</b> raw/{batchId}/</span></div>}
    {uploadError&&<div className="upload-note" role="alert" style={{color:'#ffb4b4',marginTop:16}}><CircleAlert size={18}/><span>{uploadError}</span></div>}
    <div className="instruction-row"><span><FileCheck2 size={17}/> Validate CSV</span><ArrowRight size={15}/><span><Database size={17}/> S3 Raw</span><ArrowRight size={15}/><span><Zap size={17}/> SQS & Lambda ETL</span></div>
  </>
}
function Insights({notify}){
  return <><div className="page-intro"><div className="eyebrow">INTELLIGENCE LAYER</div><h1>Meet your <span className="accent">AI Insights.</span></h1><p>Biến các kết quả truy vấn Athena thành những nhận xét dễ hiểu bằng Amazon Bedrock. Hiện đang hiển thị nội dung minh họa.</p></div>
    <div className="insight-hero"><div><Tag tone="purple"><Sparkles size={13}/> Amazon Bedrock · Optional</Tag><h2>From numbers to narratives.</h2><p>Model inference để tóm tắt KPI, xu hướng nghệ sĩ và album, không huấn luyện mô hình và không suy luận lịch sử nghe nhạc cá nhân.</p><button className="ghost-btn" onClick={()=>notify('Bedrock chưa được kết nối. Các insight bên dưới là minh họa.','info')}><Sparkles size={17}/> Generate insights <ArrowRight size={16}/></button></div><div className="ai-illustration" aria-hidden="true"><WandSparkles size={86}/></div></div>
    <div className="insights-grid">{aiCards.map(({icon:Icon,tone,tag,title,body})=><Panel key={title} className="insight-card"><div className={`insight-symbol icon-${tone}`}><Icon size={21}/></div><div className="eyebrow">{tag}</div><h3>{title}</h3><p>{body}</p><span className="demo-label"><Info size={13}/> Illustrative insight</span></Panel>)}</div>
    <Panel className="ai-how"><div><div className="eyebrow">HOW IT WORKS</div><h3>Luồng AI Insights dự kiến</h3><p>Analytics Worker gửi KPI đã tổng hợp tới Bedrock, sau đó lưu kết quả JSON vào S3 Reports. React đọc thông qua Lambda API.</p></div><div className="ai-flow"><span>Athena</span><ArrowRight size={16}/><span>Lambda Worker</span><ArrowRight size={16}/><span>Bedrock</span><ArrowRight size={16}/><span>S3 Reports</span></div></Panel>
  </>
}

function App({ role }){
  const isAdmin = role === 'Admin'
  const allowedNav = NAV.filter(item => isAdmin || item.id !== 'upload')
  const [page,setPage]=useState('dashboard')
  const [sidebarOpen,setSidebarOpen]=useState(false)
  const [notice,setNotice]=useState(null)
  const currentPage = !isAdmin && page === 'upload' ? 'dashboard' : page
  const title=useMemo(()=>NAV.find(x=>x.id===currentPage)?.label||'Dashboard',[currentPage])
  function goto(next){if(next==='upload'&&!isAdmin)return;setPage(next);setSidebarOpen(false);window.scrollTo({top:0,behavior:'smooth'})}
  function notify(text,type='info'){setNotice({text,type})}
  return <div className="shell">
    <aside className={`sidebar ${sidebarOpen?'sidebar-open':''}`}>
      <div className="brand" onClick={()=>goto('dashboard')} role="button" tabIndex={0} onKeyDown={e=>e.key==='Enter'&&goto('dashboard')}><div className="brand-mark"><Music2 size={27} strokeWidth={2.7}/></div><div><strong>spotify<span>tics.</span></strong><small>SPOTIFY DATA PLATFORM</small></div></div>
      <div className="side-label">WORKSPACE</div><nav aria-label="Main navigation">{allowedNav.map(({id,label,icon:Icon})=><button key={id} className={`nav-btn ${currentPage===id?'active':''}`} onClick={()=>goto(id)}><Icon size={20}/><span>{label}</span>{currentPage===id&&<i className="active-pin"/>}</button>)}</nav>
      <div className="sidebar-spacer"/><div className="side-project"><div className="side-project-icon"><ShieldCheck size={21}/></div><b>AWS Serverless Project</b><span>React · Cognito · Lambda · Athena · Bedrock</span><div className="side-project-progress"><div/></div><small>Frontend phase</small></div>
      <div className="side-profile"><div className="avatar">TV1</div><div><strong>Frontend Developer</strong><small>Local development</small></div><ArrowRight size={16}/></div>
    </aside>
    {sidebarOpen&&<button className="mobile-scrim" onClick={()=>setSidebarOpen(false)} aria-label="Close menu"/>}
    <div className="main-wrap"><header className="topbar"><div className="topbar-left"><button className="mobile-menu" onClick={()=>setSidebarOpen(true)} aria-label="Open menu"><Menu size={22}/></button><div className="breadcrumb"><span>Workspace</span><span className="crumb-divider">/</span><strong>{title}</strong></div></div><div className="topbar-right"><div className="top-search"><Search size={17}/><span>Spotify catalog analytics</span><kbd>DEMO</kbd></div><span className="environment"><span className="pulse-dot"/> Local Preview</span><div className="top-avatar">TV1</div></div></header>
      <main className="main-content">{currentPage==='dashboard'?<Dashboard goto={goto} isAdmin={isAdmin}/>:currentPage==='upload' && isAdmin?<Upload notify={notify}/>:<Insights notify={notify}/>}<footer className="footer"><span>Spotify Analytics · AWS Serverless Architecture</span><span>Frontend demo · 2026</span></footer></main>
    </div>
    {notice&&<div className={`toast toast-${notice.type}`} role="status"><Info size={19}/><span>{notice.text}</span><button onClick={()=>setNotice(null)} aria-label="Dismiss"><X size={16}/></button></div>}
  </div>
}

export default App
