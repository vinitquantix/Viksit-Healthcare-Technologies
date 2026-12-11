import { useEffect, useState } from "react";

const API = "http://localhost:5000/api";
async function call(path, options={}) {
  const res = await fetch(API+path,{...options,headers:{"Content-Type":"application/json",...(options.headers||{})}});
  const data=await res.json();
  if(!res.ok) throw new Error(data.message||"Request failed");
  return data;
}
const card={background:"#fff",border:"1px solid #e3ece7",borderRadius:12,padding:18};
const field={padding:10,border:"1px solid #d8e5df",borderRadius:6,minWidth:0};
export default function OperationsPanel(){
 const [tab,setTab]=useState("overview"),[overview,setOverview]=useState(null),[finance,setFinance]=useState(null),[items,setItems]=useState([]),[bookings,setBookings]=useState([]),[message,setMessage]=useState("");
 const [item,setItem]=useState({name:"",sku:"",quantity:0,unitPrice:0,expiryDate:""});
 const [sale,setSale]=useState({itemId:"",quantity:1,patientName:"",patientId:""});
 const [expense,setExpense]=useState({category:"",description:"",amount:""});
 const [assignment,setAssignment]=useState({});
 async function load(){
  try{
   const [o,f,p,a]=await Promise.all([call("/admin/overview"),call("/finance/summary"),call("/pharmacy"),call("/ambulances")]);
   setOverview(o);setFinance(f);setItems(p.items||[]);setBookings(a.bookings||[]);
  }catch(e){setMessage(e.message);}
 }
 useEffect(()=>{load();},[]);
 async function run(fn){setMessage("");try{await fn();await load();setMessage("Saved successfully.");}catch(e){setMessage(e.message);}}
 return <section style={{padding:"30px clamp(16px,5vw,70px)",background:"#f2f7f4",color:"#173f45"}}>
  <div style={{maxWidth:1200,margin:"0 auto"}}>
   <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",flexWrap:"wrap"}}>
    <div><div style={{fontSize:11,letterSpacing:2,color:"#16866e",fontWeight:800}}>HOSPITAL OPERATIONS</div><h2 style={{fontSize:28,margin:"8px 0"}}>Management & analytics</h2></div>
    <button onClick={load} style={{...field,background:"#fff",cursor:"pointer"}}>↻ Refresh data</button>
   </div>
   <div style={{display:"flex",gap:8,flexWrap:"wrap",margin:"18px 0"}}>
    {["overview","doctors","pharmacy","ambulance","finance"].map(t=><button key={t} onClick={()=>setTab(t)} style={{...field,background:tab===t?"#147b68":"#fff",color:tab===t?"#fff":"#315d55",textTransform:"capitalize",cursor:"pointer"}}>{t}</button>)}
   </div>
   {message&&<p role="status" style={{padding:10,background:"#e8f5ed",borderRadius:7}}>{message}</p>}
   {tab==="overview"&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:12}}>
    {[["Patients",overview?.patients],["Doctors",overview?.doctors],["Appointments",overview?.appointments],["Beds",overview?.beds?.totalBeds],["Ambulance requests",overview?.ambulanceRequests],["Pharmacy items",overview?.pharmacyItems],["Revenue",`₹${overview?.totalRevenue??0}`],["Expenses",`₹${overview?.totalExpenses??0}`]].map(([k,v])=><div key={k} style={card}><div style={{fontSize:12,color:"#6e8980"}}>{k}</div><strong style={{display:"block",fontSize:25,marginTop:8}}>{v??"—"}</strong></div>)}
   </div>}
   {tab==="doctors"&&<form style={card} onSubmit={e=>{e.preventDefault();run(async()=>{const f=e.currentTarget;const data=Object.fromEntries(new FormData(f).entries());const result=await call("/admin/doctors",{method:"POST",body:JSON.stringify(data)});setMessage(`Doctor account created: ${result.doctor.id}. Give the doctor this Secret Recovery Key securely: ${result.recoveryKey}. It is shown only once.`);f.reset();});}}>
    <h3>Create doctor login account</h3><p style={{fontSize:12,color:"#718780"}}>Give the doctor their generated Doctor ID and the password securely. This creates the login and a basic doctor profile.</p>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:10,marginTop:14}}>
     <input name="name" placeholder="Doctor full name" style={field} required/>
     <input name="username" placeholder="Login username" style={field} required/>
     <input name="password" type="password" minLength="8" placeholder="Temporary password (8+)" style={field} required/>
     <input name="specialization" placeholder="Specialization" style={field} required/>
     <input name="qualification" placeholder="Qualification" style={field}/>
     <input name="experience" type="number" min="0" placeholder="Experience (years)" style={field}/>
     <input name="consultationFee" type="number" min="0" placeholder="Consultation fee ₹" style={field}/>
     <input name="email" type="email" placeholder="Email (optional)" style={field}/>
     <input name="phone" placeholder="Phone (optional)" style={field}/>
     <input name="dob" type="date" placeholder="Date of birth" style={field} required/>
    </div><button className="button-primary" style={{marginTop:14}}>Create doctor account</button>
   </form>}
   {tab==="pharmacy"&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:16}}>
    <form style={card} onSubmit={e=>{e.preventDefault();run(async()=>{await call("/pharmacy/items",{method:"POST",body:JSON.stringify(item)});setItem({name:"",sku:"",quantity:0,unitPrice:0,expiryDate:""});});}}>
     <h3>Add medicine / inventory</h3>{[["name","Medicine name"],["sku","SKU"],["quantity","Opening quantity"],["unitPrice","Selling price (₹)"],["expiryDate","Expiry date (optional)"]].map(([k,label])=><label key={k} style={{display:"block",fontSize:12,margin:"10px 0"}}>{label}<input style={{...field,width:"100%",marginTop:5}} type={["quantity","unitPrice"].includes(k)?"number":k==="expiryDate"?"date":"text"} value={item[k]} onChange={e=>setItem({...item,[k]:e.target.value})} required={k!=="expiryDate"}/></label>)}<button className="button-primary">Save inventory</button>
    </form>
    <form style={card} onSubmit={e=>{e.preventDefault();run(async()=>{await call("/pharmacy/sales",{method:"POST",body:JSON.stringify(sale)});setSale({itemId:"",quantity:1,patientName:"",patientId:""});});}}>
     <h3>Record paid pharmacy sale</h3><label style={{display:"block",fontSize:12}}>Medicine<select style={{...field,width:"100%",marginTop:5}} value={sale.itemId} onChange={e=>setSale({...sale,itemId:e.target.value})} required><option value="">Select item</option>{items.map(x=><option key={x.id} value={x.id}>{x.name} · stock {x.quantity} · ₹{x.unitPrice}</option>)}</select></label>
     <label style={{display:"block",fontSize:12,marginTop:10}}>Quantity<input type="number" min="1" style={{...field,width:"100%",marginTop:5}} value={sale.quantity} onChange={e=>setSale({...sale,quantity:e.target.value})}/></label>
     <label style={{display:"block",fontSize:12,marginTop:10}}>Patient name (optional)<input style={{...field,width:"100%",marginTop:5}} value={sale.patientName} onChange={e=>setSale({...sale,patientName:e.target.value})}/></label>
     <button className="button-primary" style={{marginTop:15}}>Record sale as paid</button>
    </form>
    <div style={{...card,gridColumn:"1/-1"}}><h3>Inventory</h3>{items.length?items.map(x=><p key={x.id} style={{borderBottom:"1px solid #edf1ee",padding:"9px 0"}}>{x.name} · {x.sku} · {x.quantity} units · ₹{x.unitPrice}</p>):"No medicines added yet."}</div>
   </div>}
   {tab==="ambulance"&&<div style={card}><h3>Ambulance requests · Manual dispatch</h3><p style={{fontSize:12,color:"#718780"}}>This module does not use GPS tracking.</p>{bookings.length?bookings.map(b=><div key={b.id} style={{borderTop:"1px solid #e7efea",padding:"14px 0",display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:10,alignItems:"center"}}><div><b>{b.patientName}</b><small style={{display:"block"}}>{b.phone} · {b.reason}</small><small>{b.pickupAddress}</small></div><select style={field} value={assignment[b.id]?.status||b.status} onChange={e=>setAssignment({...assignment,[b.id]:{...assignment[b.id],status:e.target.value}})}>{["Requested","Assigned","Dispatched","Completed","Cancelled"].map(x=><option>{x}</option>)}</select><input style={field} placeholder="Vehicle / ambulance ID" value={assignment[b.id]?.assignedVehicle??b.assignedVehicle} onChange={e=>setAssignment({...assignment,[b.id]:{...assignment[b.id],assignedVehicle:e.target.value}})}/><input style={field} placeholder="Assigned staff" value={assignment[b.id]?.assignedStaff??b.assignedStaff} onChange={e=>setAssignment({...assignment,[b.id]:{...assignment[b.id],assignedStaff:e.target.value}})}/><button onClick={()=>run(()=>call(`/ambulances/${b.id}`,{method:"PATCH",body:JSON.stringify(assignment[b.id]||{status:b.status})}))} style={field}>Save assignment</button></div>):"No ambulance requests yet."}</div>}
   {tab==="finance"&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:12}}>
    {[["Paid revenue",finance?.totalRevenue],["Expenses",finance?.totalExpenses],["Net before tax",finance?.netBeforeTax],["Appointment revenue",finance?.appointmentRevenue],["Pharmacy revenue",finance?.pharmacyRevenue],["Bed revenue",finance?.bedRevenue]].map(([k,v])=><div style={card} key={k}><small>{k}</small><h2>₹{v??0}</h2></div>)}
    <form style={{...card,gridColumn:"1/-1"}} onSubmit={e=>{e.preventDefault();run(async()=>{const f=e.currentTarget;const d=Object.fromEntries(new FormData(f).entries());d.amount=Number(d.amount);await call("/finance/payments",{method:"POST",body:JSON.stringify(d)});f.reset();});}}>
     <h3>Record a payment received</h3><p style={{fontSize:12,color:"#718780"}}>Only select Paid after the payment has actually been received and verified.</p>
     <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:9}}><select name="source" style={field}><option>Appointment</option><option>Bed</option><option>Pharmacy</option><option>Other</option></select><input name="description" style={field} placeholder="Payment description" required/><input name="amount" type="number" min="0.01" step="0.01" style={field} placeholder="Amount ₹" required/><select name="status" style={field}><option>Paid</option><option>Unpaid</option></select><input name="referenceId" style={field} placeholder="Reference ID (optional)"/></div><button className="button-primary" style={{marginTop:12}}>Save payment record</button>
    </form>
    <form style={{...card,gridColumn:"1/-1"}} onSubmit={e=>{e.preventDefault();run(async()=>{await call("/finance/expenses",{method:"POST",body:JSON.stringify(expense)});setExpense({category:"",description:"",amount:""});});}}>
     <h3>Record an expense</h3><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:9}}><input style={field} placeholder="Category" value={expense.category} onChange={e=>setExpense({...expense,category:e.target.value})} required/><input style={field} placeholder="Description" value={expense.description} onChange={e=>setExpense({...expense,description:e.target.value})} required/><input style={field} type="number" min="0.01" step="0.01" placeholder="Amount ₹" value={expense.amount} onChange={e=>setExpense({...expense,amount:e.target.value})} required/><button className="button-primary">Save expense</button></div>
    </form>
   </div>}
  </div>
 </section>
}
