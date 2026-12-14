import React, { useMemo, useState } from 'react'
import { Sun, MapPin, Ruler, Zap, IndianRupee, Leaf, Clock3, Search, Download, RotateCcw, Info, ChevronDown, PanelsTopLeft, CircleHelp, CheckCircle2, LoaderCircle } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const fmt = (n, digits=0) => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: digits, minimumFractionDigits: digits })
const DEFAULT = { city: 'Ludhiana', lat: 30.901, lon: 75.8573, area: 500, usable: 75, panelW: 550, panelArea: 21.5, sun: 5.0, pr: 80, tariff: 8, costPerKw: 55000, co2: 0.7 }

function Field({label, hint, children}) {
  return <label className="field"><span className="field-label">{label}{hint && <small>{hint}</small>}</span>{children}</label>
}
function Metric({icon:Icon, label, value, unit, note, accent=''}) {
  return <div className="metric"><div className="metric-head"><span>{label}</span><i className={accent}><Icon size={17}/></i></div><div className="metric-value">{value}<small>{unit}</small></div><p>{note}</p></div>
}

export default function App() {
  const [form, setForm] = useState(DEFAULT)
  const [cityQuery, setCityQuery] = useState('Ludhiana')
  const [busy, setBusy] = useState(false)
  const [weatherStatus, setWeatherStatus] = useState('Using editable sunlight estimate')
  const [weatherDays, setWeatherDays] = useState([])
  const [error, setError] = useState('')
  const [showAssumptions, setShowAssumptions] = useState(false)
  const update = (key, value) => setForm(f => ({...f, [key]: value}))

  const results = useMemo(() => {
    const usableArea = Math.max(0, form.area * form.usable / 100)
    const panels = Math.floor(usableArea / Math.max(1, form.panelArea))
    const capacity = panels * form.panelW / 1000
    const monthly = capacity * form.sun * 30 * form.pr / 100
    const annual = monthly * 12
    const monthlySavings = monthly * form.tariff
    const installCost = capacity * form.costPerKw
    const payback = monthlySavings > 0 ? installCost / (monthlySavings * 12) : 0
    const co2 = annual * form.co2
    return { usableArea, panels, capacity, monthly, annual, monthlySavings, installCost, payback, co2 }
  }, [form])

  const chartData = useMemo(() => {
    const seasonal = [0.78,0.84,0.96,1.04,1.12,1.13,1.08,1.02,0.94,0.86,0.73,0.70]
    return seasonal.map((factor, i) => ({ month: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][i], generation: Math.round(results.monthly * factor) }))
  }, [results.monthly])

  async function lookupCity() {
    if (!cityQuery.trim()) return
    setBusy(true); setError('')
    try {
      const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityQuery)}&count=1&language=en&format=json`)
      if (!geo.ok) throw new Error('Location lookup failed')
      const g = await geo.json()
      const place = g.results?.[0]
      if (!place) throw new Error('City not found. Try a nearby larger city.')
      const weather = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&daily=shortwave_radiation_sum&forecast_days=7&timezone=auto`)
      if (!weather.ok) throw new Error('Solar weather data unavailable')
      const w = await weather.json()
      const vals = (w.daily?.shortwave_radiation_sum || []).filter(x => Number.isFinite(x))
      if (!vals.length) throw new Error('No solar radiation data returned')
      const average = vals.reduce((a,b)=>a+b,0) / vals.length
      update('city', `${place.name}${place.admin1 ? ', '+place.admin1 : ''}`)
      update('lat', place.latitude); update('lon', place.longitude)
      update('sun', Number(average.toFixed(1)))
      setWeatherDays(vals)
      setWeatherStatus('7-day Open-Meteo solar radiation average')
    } catch (e) {
      setError(e.message || 'Could not retrieve solar weather data.')
      setWeatherStatus('Manual sunlight estimate')
    } finally { setBusy(false) }
  }

  function downloadReport() {
    const rows = [
      ['SolarRoof estimate','Value'],['Location',form.city],['Roof area (sq ft)',form.area],['Usable roof (%)',form.usable],
      ['Usable roof area (sq ft)',results.usableArea.toFixed(1)],['Panel wattage (W)',form.panelW],['Estimated panel count',results.panels],
      ['Estimated system capacity (kW)',results.capacity.toFixed(2)],['Peak sun hours/day',form.sun],['Performance ratio (%)',form.pr],
      ['Estimated monthly generation (kWh)',results.monthly.toFixed(1)],['Estimated annual generation (kWh)',results.annual.toFixed(1)],
      ['Electricity tariff (₹/kWh)',form.tariff],['Estimated monthly savings (₹)',results.monthlySavings.toFixed(0)],
      ['Estimated installation cost (₹)',results.installCost.toFixed(0)],['Simple payback (years)',results.payback.toFixed(1)],
      ['Estimated avoided CO2 (kg/year)',results.co2.toFixed(0)]
    ]
    const blob = new Blob([rows.map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(',')).join('\n')], {type:'text/csv;charset=utf-8'})
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'solarroof-estimate.csv'; a.click(); URL.revokeObjectURL(a.href)
  }

  function reset() { setForm(DEFAULT); setCityQuery(DEFAULT.city); setWeatherStatus('Using editable sunlight estimate'); setWeatherDays([]); setError('') }

  return <div className="app">
    <header className="topbar"><a className="brand" href="#"><span className="brand-icon"><Sun size={22}/></span><span>Solar<span className="brand-light">Roof</span><small>SOLAR POTENTIAL CALCULATOR</small></span></a><div className="top-right"><span className="status"><i/> ESTIMATE TOOL</span><button className="outline-btn" onClick={downloadReport}><Download size={15}/> Export report</button></div></header>
    <main className="wrap">
      <section className="hero"><div><div className="kicker"><span/> RENEWABLE ENERGY PLANNER</div><h1>Make your rooftop<br/><em>work for you.</em></h1><p>Discover your rooftop’s solar potential. Estimate system size, clean energy generation, savings and payback — in minutes.</p></div><div className="hero-art"><div className="sun-disc"><Sun size={47}/></div><div className="roof-shape"><div className="roof-panels">{Array.from({length:12},(_,i)=><i key={i}/>)}</div></div><div className="art-caption"><Zap size={14}/> POWER YOUR ROOF WITH THE SUN</div></div></section>

      <div className="section-heading"><div><span className="step">01</span><div><h2>Tell us about your rooftop</h2><p>Adjust the inputs to match your property and local conditions.</p></div></div><button className="reset-btn" onClick={reset}><RotateCcw size={14}/> Reset</button></div>
      <section className="calculator-grid">
        <div className="panel inputs-panel">
          <div className="panel-title"><MapPin size={17}/><div><b>Location & sunlight</b><small>Use your city to fetch a local solar resource estimate.</small></div></div>
          <div className="search-row"><input value={cityQuery} onChange={e=>setCityQuery(e.target.value)} onKeyDown={e=>e.key==='Enter'&&lookupCity()} placeholder="Enter city, e.g. Ludhiana"/><button onClick={lookupCity} disabled={busy}>{busy?<LoaderCircle className="spin" size={16}/>:<Search size={16}/>} {busy?'Checking':'Find location'}</button></div>
          <div className="location-meta"><span><MapPin size={13}/>{form.city}</span><span className="api-status"><i/> {weatherStatus}</span></div>
          {error && <div className="error-msg">{error}</div>}
          <div className="field-grid">
            <Field label="Roof area" hint="square feet"><div className="input-unit"><input type="number" min="0" value={form.area} onChange={e=>update('area',Math.max(0,Number(e.target.value)))}/><span>sq ft</span></div></Field>
            <Field label="Usable roof area" hint="after obstacles & shade"><div className="range-wrap"><input type="range" min="30" max="100" value={form.usable} onChange={e=>update('usable',Number(e.target.value))}/><b>{form.usable}%</b></div></Field>
            <Field label="Panel capacity"><div className="input-unit"><input type="number" min="100" max="800" value={form.panelW} onChange={e=>update('panelW',Math.max(100,Number(e.target.value)))}/><span>watts</span></div></Field>
            <Field label="Panel footprint"><div className="input-unit"><input type="number" min="5" value={form.panelArea} onChange={e=>update('panelArea',Math.max(5,Number(e.target.value)))}/><span>sq ft</span></div></Field>
            <Field label="Peak sun hours"><div className="input-unit"><input type="number" min="0" max="10" step=".1" value={form.sun} onChange={e=>update('sun',Math.min(10,Math.max(0,Number(e.target.value))))}/><span>hours/day</span></div></Field>
            <Field label="System performance"><div className="input-unit"><input type="number" min="50" max="95" value={form.pr} onChange={e=>update('pr',Math.min(95,Math.max(50,Number(e.target.value))))}/><span>%</span></div></Field>
          </div>
          <div className="assumption-toggle" onClick={()=>setShowAssumptions(v=>!v)}><Info size={15}/> Financial & emissions assumptions <ChevronDown size={15} className={showAssumptions?'turned':''}/></div>
          {showAssumptions && <div className="field-grid extra-fields">
            <Field label="Electricity tariff"><div className="input-unit"><input type="number" min="0" step=".5" value={form.tariff} onChange={e=>update('tariff',Math.max(0,Number(e.target.value)))}/><span>₹ / kWh</span></div></Field>
            <Field label="Installed cost assumption"><div className="input-unit"><input type="number" min="0" step="1000" value={form.costPerKw} onChange={e=>update('costPerKw',Math.max(0,Number(e.target.value)))}/><span>₹ / kW</span></div></Field>
            <Field label="Grid CO₂ factor"><div className="input-unit"><input type="number" min="0" step=".05" value={form.co2} onChange={e=>update('co2',Math.max(0,Number(e.target.value)))}/><span>kg / kWh</span></div></Field>
          </div>}
          <div className="input-footnote"><CircleHelp size={14}/> Estimates depend on usable roof space, shading, orientation, tilt and local conditions.</div>
        </div>
        <aside className="panel capacity-panel"><div className="capacity-top"><span>YOUR ROOFTOP POTENTIAL</span><span className="sun-icon"><Sun size={17}/></span></div><div className="capacity-number">{fmt(results.capacity,2)}<small>kW</small></div><p>Estimated solar system capacity</p><div className="roof-visual"><div className="roof-outline"><div className="roof-grid">{Array.from({length:Math.max(0,Math.min(24,results.panels))},(_,i)=><i key={i}/>)}</div></div><div className="roof-ground"/></div><div className="capacity-stats"><div><span>Usable roof</span><b>{fmt(results.usableArea,0)} sq ft</b></div><div><span>Panel quantity</span><b>{results.panels} panels</b></div></div><div className="capacity-note"><CheckCircle2 size={15}/> Based on your selected panel size and roof area.</div></aside>
      </section>

      <div className="section-heading results-heading"><div><span className="step">02</span><div><h2>Your solar estimate</h2><p>A preliminary view of what your rooftop could produce.</p></div></div><span className="estimate-tag">ESTIMATED RESULTS</span></div>
      <section className="metrics-grid">
        <Metric icon={Zap} label="Monthly generation" value={fmt(results.monthly,0)} unit="kWh" note={`${fmt(results.annual,0)} kWh estimated per year`} />
        <Metric icon={IndianRupee} label="Monthly bill savings" value={`₹${fmt(results.monthlySavings,0)}`} unit="" note={`At ₹${fmt(form.tariff,2)} per unit`} accent="gold"/>
        <Metric icon={Clock3} label="Simple payback" value={results.payback?fmt(results.payback,1):'—'} unit={results.payback?'years':''} note={`Estimated system cost ₹${fmt(results.installCost,0)}`} accent="blue"/>
        <Metric icon={Leaf} label="CO₂ avoided" value={fmt(results.co2,0)} unit="kg/yr" note="Illustrative grid-emissions estimate" accent="mint"/>
      </section>

      <section className="panel chart-panel"><div className="chart-head"><div><span className="mini-kicker">SEASONAL ESTIMATE</span><h2>Expected monthly solar generation</h2><p>Illustrative seasonal profile scaled to your estimated system size.</p></div><div className="chart-total"><b>{fmt(results.annual,0)}</b><small>kWh / year</small></div></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{top:12,right:12,left:-15,bottom:0}}><defs><linearGradient id="solarArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a8df66" stopOpacity={.28}/><stop offset="100%" stopColor="#a8df66" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#254236" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="month" tick={{fill:'#8ca397',fontSize:11}} axisLine={false} tickLine={false}/><YAxis tick={{fill:'#8ca397',fontSize:10}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{background:'#102a20',border:'1px solid #365543',borderRadius:9,color:'#edf5ed'}} formatter={v=>[`${fmt(v)} kWh`,'Estimated generation']}/><Area type="monotone" dataKey="generation" stroke="#b4e777" strokeWidth={2.5} fill="url(#solarArea)"/></AreaChart></ResponsiveContainer></div></section>
      <div className="disclaimer"><Info size={16}/><p><b>Planning estimate, not an installation quote.</b> Solar output and savings are indicative. Actual results depend on roof direction, tilt, shading, equipment, weather, tariffs and local net-metering rules. Ask a qualified installer to inspect your roof before making a purchase decision.</p></div>
      <footer><span><Sun size={15}/> SolarRoof</span><span>Helping rooftops become clean-energy assets.</span></footer>
    </main>
  </div>
}
