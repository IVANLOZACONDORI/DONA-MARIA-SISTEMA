const API='http://localhost:4000/api';
const BUSINESS={name:'Tienda Doña María',subtitle:'Compra en Mi Barrio',phone:'Cel. 71234567',address:'Mercado Kollasuyo, Puesto N.º 117 - La Paz',nit:'NIT: S/N'};
let token=localStorage.getItem('token');
let currentUser=JSON.parse(localStorage.getItem('user')||'null');
let saleItems=[]; let paymentMethod='efectivo'; let qrTimer=null; let paymentSessionId=null; let qrPaid=false;
const $=s=>document.querySelector(s);
const api=(url,opt={})=>fetch(API+url,{...opt,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,...opt.headers}}).then(async r=>{const data=await r.json().catch(()=>({})); if(!r.ok)throw new Error(data.message||'No se pudo completar la acción'); return data;});
$('#menuBtn').onclick=()=>$('#sidebar').classList.toggle('open');
$('#logout').onclick=()=>{localStorage.clear();location.reload()};
$('#loginBtn').onclick=login;
document.querySelectorAll('.main-nav button').forEach(b=>b.onclick=()=>show(b.dataset.view));
document.addEventListener('keydown',e=>{if(e.key==='Enter' && !$('#login').hidden) login();});
async function login(){try{$('#loginMsg').textContent='';const r=await fetch(API+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:$('#username').value.trim(),password:$('#password').value})}).then(r=>r.json());if(!r.token) throw new Error(r.message||'Credenciales incorrectas');token=r.token;currentUser=r.user;localStorage.setItem('token',token);localStorage.setItem('user',JSON.stringify(currentUser));$('#login').hidden=true;$('#login').style.display='none';start();}catch(e){$('#loginMsg').textContent=e.message;}}
async function start(){
  if(!token){showLogin();return;}
  try{const me=await api('/auth/me'); currentUser=me.user||currentUser; localStorage.setItem('user',JSON.stringify(currentUser));}
  catch(e){localStorage.clear(); token=null; currentUser=null; showLogin(); return;}
  document.body.classList.remove('logged-out'); document.body.classList.add('logged-in');
  $('#login').hidden=true; $('#login').style.display='none'; $('#app').hidden=false; $('#app').style.display='block';
  paintUser(); applyRoleMenu(); await refreshSystemAlert(); show('dashboard');
}
function showLogin(){document.body.classList.remove('logged-in');document.body.classList.add('logged-out');$('#login').hidden=false;$('#login').style.display='grid';$('#app').hidden=true;$('#app').style.display='none';}

function paintUser(){if(!currentUser)return;$('#userName').textContent=currentUser.nombre||currentUser.username;$('#userRole').textContent=(currentUser.role==='admin'?'Administrador':'Empleado')+' · '+currentUser.username;}
function applyRoleMenu(){document.querySelectorAll('.admin-only').forEach(x=>x.hidden=currentUser?.role!=='admin');}
function money(n){return 'Bs. '+Number(n||0).toFixed(2)}
function titleFor(v){return {dashboard:'Inicio',productos:'Productos e inventario',ventas:'Nueva venta',compras:'Compras',proveedores:'Proveedores',usuarios:'Usuarios del sistema',reportes:'Reportes y alertas'}[v]||'Inicio'}
async function show(v){if(v==='usuarios'&&currentUser?.role!=='admin')v='dashboard';document.querySelectorAll('.main-nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===v));document.querySelectorAll('.view').forEach(x=>x.hidden=true);$('#'+v).hidden=false;$('#pageTitle').textContent=titleFor(v); await ({dashboard,productos,ventas,compras,proveedores,usuarios,reportes}[v])(); $('#sidebar').classList.remove('open');}
function table(rows,cols){return `<div class="table-wrap"><table><thead><tr>${cols.map(c=>`<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${cols.map(c=>`<td>${r[c[1]]??''}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${cols.length}">Sin registros todavía.</td></tr>`}</tbody></table></div>`}
function daysLeft(date){if(!date)return ''; const d=new Date(date+'T00:00:00'); return Math.ceil((d-new Date())/86400000)}
async function refreshSystemAlert(){try{const a=await api('/alerts');const vencen=a.filter(x=>x.fecha_vencimiento&&daysLeft(x.fecha_vencimiento)<=30);const box=$('#systemAlert');if(!vencen.length){box.hidden=true;return;}const names=vencen.slice(0,5).map(x=>`${x.nombre} (${daysLeft(x.fecha_vencimiento)} días)`).join(', ');box.innerHTML=`<button onclick="show('reportes')">Revisar</button>⚠️ <b>Productos próximos a vencer:</b> ${names}.`;box.hidden=false;}catch(e){}}
async function dashboard(){const d=await api('/reports/dashboard');$('#dashboard').innerHTML=`<div class="grid"><div class="stat"><b>${d.productos}</b><span>Productos registrados</span></div><div class="stat"><b>${d.alertas}</b><span>Alertas activas</span></div><div class="stat"><b>${money(d.ventasHoy)}</b><span>Ventas de hoy</span></div><div class="stat"><b>${money(d.ventasMes)}</b><span>Ventas del mes</span></div></div><br><div class="card"><h3>Productos con mayor movimiento</h3>${table(d.top,[['Producto','nombre'],['Cantidad vendida','cantidad']])}</div>`;}
async function productos(){const rows=await api('/products');$('#productos').innerHTML=`<div class="card"><h3>Productos e inventario</h3><div class="form"><input id="pn" placeholder="Nombre del producto"><input id="pc" placeholder="Código"><input id="pv" type="number" step="0.01" placeholder="Precio de venta"><input id="ps" type="number" placeholder="Stock inicial"><input id="pm" type="number" placeholder="Stock mínimo"><input id="pf" type="date"><button onclick="saveProduct()">Guardar producto</button></div>${table(rows.map(r=>({...r,precio_venta:money(r.precio_venta),stock:r.stock<=r.stock_minimo?`<span class="badge">${r.stock}</span>`:r.stock,estado:r.fecha_vencimiento&&daysLeft(r.fecha_vencimiento)<=30?`<span class="badge">Por vencer</span>`:'Vigente'})),[['Código','codigo'],['Nombre','nombre'],['Categoría','categoria'],['Precio','precio_venta'],['Stock','stock'],['Vence','fecha_vencimiento'],['Estado','estado']])}</div>`;}
async function saveProduct(){await api('/products',{method:'POST',body:JSON.stringify({nombre:$('#pn').value,codigo:$('#pc').value,precio_venta:+$('#pv').value,precio_compra:0,stock:+$('#ps').value,stock_minimo:+$('#pm').value||5,fecha_vencimiento:$('#pf').value||null})});await refreshSystemAlert();productos();}
async function ventas(){
  if(qrTimer)clearInterval(qrTimer);
  const ps=await api('/products');
  const history=await api('/sales');
  if(!saleItems.length && ps[0]) saleItems.push({product_id:ps[0].id,cantidad:1,precio_unitario:ps[0].precio_venta});
  const opts=ps.map(p=>`<option value="${p.id}" data-price="${p.precio_venta}">${p.nombre} - ${money(p.precio_venta)} (Stock ${p.stock})</option>`).join('');
  const total=saleItems.reduce((a,x)=>a+(Number(x.cantidad||0)*Number(x.precio_unitario||0)),0);
  const rows=history.slice(0,10).map(v=>({...v,fecha:new Date(v.fecha).toLocaleString(),total:money(v.total),payment_method:v.payment_method==='qr'?'QR':'Efectivo',accion:`<button class="mini" onclick="previewTicket(${v.id})">Ver detalle</button>`}));
  $('#ventas').innerHTML=`<div class="sale-layout"><div class="card"><h3>Nueva venta</h3><div class="items">${saleItems.map((x,i)=>itemRow(opts,i,x)).join('')}</div><br><div class="toolbar"><button onclick="addSaleItem()">+ Agregar producto</button></div></div><div class="pay-box"><h3>Resumen de pago</h3><div class="stat"><b>${money(total)}</b><span>Total a pagar</span></div><div class="pay-methods"><button class="${paymentMethod==='efectivo'?'active':''}" onclick="setPayment('efectivo')">Efectivo</button><button class="${paymentMethod==='qr'?'active':''}" onclick="setPayment('qr')">QR</button></div>${paymentMethod==='efectivo'?`<label>Recibido del cliente</label><input id="pago" type="number" step="0.01" placeholder="Monto recibido"><br><br>`:`<div class="qr-card"><img id="qrImg" alt="QR de pago"><p>Escanea para pagar <b>${money(total)}</b></p><div id="qrStatus" class="qr-status waiting">Esperando escaneo...</div></div><br>`}<button id="finishSaleBtn" onclick="saveSale()" ${paymentMethod==='qr'?'disabled':''}>Finalizar venta</button></div></div><br><div id="ticketPreview"></div><br><div class="card"><h3>Historial de ventas</h3><p class="muted">Puede previsualizar el detalle de cualquier venta e imprimir el comprobante.</p>${table(rows,[['Fecha','fecha'],['Método','payment_method'],['Total','total'],['Cajero','usuario'],['Detalle','accion']])}</div>`;
  saleItems.forEach((x,i)=>{const s=document.querySelector(`#prod_${i}`); if(s) s.value=x.product_id;});
  if(paymentMethod==='qr') loadQr(total);
}
function itemRow(opts,i,x={}){return `<div class="item-row"><select id="prod_${i}" onchange="setProduct(${i},this)">${opts}</select><input type="number" min="1" placeholder="Cantidad" value="${x.cantidad||1}" onchange="saleItems[${i}].cantidad=+this.value;ventas()"><input type="number" step="0.01" placeholder="Precio" value="${x.precio_unitario||0}" onchange="saleItems[${i}].precio_unitario=+this.value;ventas()"><button onclick="saleItems.splice(${i},1);ventas()">Quitar</button></div>`}
function setProduct(i,el){saleItems[i].product_id=+el.value;saleItems[i].precio_unitario=+el.selectedOptions[0].dataset.price;ventas();}
function addSaleItem(){saleItems.push({cantidad:1,precio_unitario:0});ventas()}
function setPayment(m){paymentMethod=m; paymentSessionId=null; qrPaid=false; if(qrTimer) clearInterval(qrTimer); ventas()}
async function loadQr(total){
  if(qrTimer) clearInterval(qrTimer);
  qrPaid=false; paymentSessionId=null;
  const r=await api('/payments/qr?total='+encodeURIComponent(total)+'&clientHost='+encodeURIComponent(location.hostname)); paymentSessionId=r.sessionId;
  const img=$('#qrImg'); if(img) img.src=r.dataUrl;
  const s=$('#qrStatus'); if(s){s.className='qr-status waiting'; s.textContent='Esperando que el cliente escanee el QR...';}
  const btn=$('#finishSaleBtn'); if(btn) btn.disabled=true;
  qrTimer=setInterval(async()=>{try{const st=await api('/payments/status/'+paymentSessionId); if(st.status==='pagado'){qrPaid=true; clearInterval(qrTimer); const q=$('#qrStatus'); if(q){q.className='qr-status success'; q.textContent='Pago con éxito';} const b=$('#finishSaleBtn'); if(b) b.disabled=false;}}catch(e){}},1800);
}

async function saveSale(){
  try{
    if(paymentMethod==='qr' && !qrPaid){alert('El cliente debe escanear el QR y el sistema debe confirmar el pago antes de finalizar.'); return;}
    const pago=paymentMethod==='qr'?0:+($('#pago')?.value||0);
    const r=await api('/sales',{method:'POST',body:JSON.stringify({pago,items:saleItems,payment_method:paymentMethod,payment_session_id:paymentSessionId})});
    saleItems=[]; paymentSessionId=null; qrPaid=false; if(qrTimer) clearInterval(qrTimer);
    await refreshSystemAlert(); await ventas(); await previewTicket(r.id);
  }catch(e){alert(e.message)}
}


function ticketHtml(data){
  const sale=data.sale||{}; const items=data.items||[];
  const fecha=sale.fecha?new Date(sale.fecha).toLocaleString():new Date().toLocaleString();
  const rows=items.map((x,idx)=>`<tr><td>${idx+1}</td><td>${x.nombre}</td><td>${Number(x.cantidad).toFixed(0)}</td><td>${money(x.precio_unitario)}</td><td>${money(x.subtotal)}</td></tr>`).join('');
  const factura=String(sale.id||0).padStart(6,'0');
  return `<div class="ticket-card professional-doc">
    <div class="doc-header">
      <img src="assets/logo-dm.png" alt="Logo Doña María">
      <div class="doc-business"><h2>${BUSINESS.name}</h2><p>${BUSINESS.subtitle}</p><p>${BUSINESS.phone} · ${BUSINESS.address}</p><p>${BUSINESS.nit}</p></div>
      <div class="doc-number"><span>COMPROBANTE</span><b>N° ${factura}</b></div>
    </div>
    <div class="boxed-grid">
      <div><label>Fecha y hora</label><b>${fecha}</b></div>
      <div><label>Cajero</label><b>${sale.usuario||currentUser?.nombre||currentUser?.username||'Sistema'}</b></div>
      <div><label>Método de pago</label><b>${sale.payment_method==='qr'?'QR confirmado':'Efectivo'}</b></div>
      <div><label>Estado</label><b>Pagado</b></div>
    </div>
    <div class="table-wrap doc-table"><table><thead><tr><th>N°</th><th>Producto</th><th>Cant.</th><th>Precio unit.</th><th>Subtotal</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="totals-box"><div><span>Total</span><b>${money(sale.total)}</b></div><div><span>Recibido</span><b>${money(sale.pago)}</b></div><div><span>Cambio</span><b>${money(sale.cambio)}</b></div></div>
    <p class="doc-note">Gracias por su compra. Revise su producto antes de retirarse.</p>
    <div class="toolbar no-print"><button onclick="printTicket()">Imprimir comprobante</button><button class="ghost" onclick="document.getElementById('ticketPreview').innerHTML=''">Cerrar</button></div>
  </div>`;
}
async function previewTicket(id){
  try{
    const data=await api('/sales/'+id+'/ticket');
    const box=$('#ticketPreview');
    if(box){box.innerHTML=ticketHtml(data); box.scrollIntoView({behavior:'smooth',block:'start'});} 
  }catch(e){alert(e.message)}
}
function printTicket(){
  const content=$('#ticketPreview')?.innerHTML;
  if(!content){alert('Primero previsualice el detalle de venta.'); return;}
  const w=window.open('','_blank','width=820,height=900');
  w.document.write(`<!doctype html><html><head><title>Comprobante Doña María</title><style>
    body{font-family:Arial,sans-serif;margin:0;padding:24px;color:#17212b;background:#fff}
    .professional-doc{max-width:760px;margin:auto;border:1px solid #f1dfd1;border-radius:18px;padding:20px}
    .doc-header{display:grid;grid-template-columns:86px 1fr 150px;gap:14px;align-items:center;border-bottom:3px solid #ff6a00;padding-bottom:14px;margin-bottom:14px}
    .doc-header img{width:82px;height:82px;border-radius:18px;object-fit:cover}.doc-business h2{margin:0;color:#ff4b10;font-size:24px}.doc-business p{margin:2px 0;color:#444;font-size:13px}.doc-number{border:1px solid #ffb36e;border-radius:14px;padding:12px;text-align:center;background:#fff7ef}.doc-number span{font-size:11px;font-weight:bold;color:#8a3600}.doc-number b{display:block;font-size:19px;margin-top:3px}.boxed-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:14px 0}.boxed-grid div,.totals-box div{border:1px solid #f1dfd1;border-radius:12px;padding:10px;background:#fffaf7}.boxed-grid label{display:block;font-size:10px;text-transform:uppercase;color:#8a3600;font-weight:bold;margin-bottom:5px}.boxed-grid b{font-size:12px}table{width:100%;border-collapse:collapse;margin-top:10px}th,td{border:1px solid #eadfd8;padding:9px;text-align:left;font-size:13px}th{background:#fff4ec;color:#8a3600;text-transform:uppercase;font-size:11px}.totals-box{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px}.totals-box div{display:flex;justify-content:space-between}.totals-box b{color:#ff302f}.doc-note{text-align:center;color:#555;border-top:1px dashed #ddd;margin-top:18px;padding-top:12px}.no-print{display:none}@media print{body{padding:0}.professional-doc{border:0;max-width:100%;border-radius:0}.doc-header{grid-template-columns:76px 1fr 140px}.boxed-grid{grid-template-columns:repeat(2,1fr)}}
    </style></head><body>${content}<script>window.onload=()=>{window.print();setTimeout(()=>window.close(),600)}<\/script></body></html>`);
  w.document.close();
}
async function compras(){$('#compras').innerHTML=`<div class="card"><h3>Compras a proveedores</h3><p class="muted">Los empleados pueden registrar y consultar compras para actualizar inventario.</p>${table(await api('/purchases'),[['Fecha','fecha'],['Proveedor','proveedor'],['Total','total']])}</div>`;}
async function proveedores(){const rows=await api('/suppliers');$('#proveedores').innerHTML=`<div class="card"><h3>Proveedores</h3><div class="form"><input id="sn" placeholder="Nombre"><input id="st" placeholder="Teléfono"><input id="sd" placeholder="Dirección"><button onclick="saveSupplier()">Guardar proveedor</button></div>${table(rows,[['Nombre','nombre'],['NIT','nit'],['Teléfono','telefono'],['Dirección','direccion']])}</div>`}
async function saveSupplier(){await api('/suppliers',{method:'POST',body:JSON.stringify({nombre:$('#sn').value,telefono:$('#st').value,direccion:$('#sd').value})});proveedores();}
async function usuarios(){const rows=await api('/users');$('#usuarios').innerHTML=`<div class="card"><h3>Administrar usuarios</h3><p class="muted">El administrador puede crear empleados. Los empleados solo tienen acceso operativo: vender, comprar, ver productos, stock e inventario.</p><div class="form"><input id="un" placeholder="Nombre completo"><input id="ue" type="email" placeholder="Correo"><input id="up" type="password" placeholder="Contraseña"><select id="ur"><option value="operador">Empleado</option><option value="admin">Administrador</option></select><button onclick="saveUser()">Crear usuario</button></div>${table(rows.map(r=>({...r,role:r.role==='admin'?'Administrador':'Empleado',activo:r.activo?'Activo':'Inactivo'})),[['Nombre','nombre'],['Correo','username'],['Rol','role'],['Estado','activo']])}</div>`;}
async function saveUser(){await api('/users',{method:'POST',body:JSON.stringify({nombre:$('#un').value,username:$('#ue').value,password:$('#up').value,role:$('#ur').value})});usuarios();}
async function reportes(){const a=await api('/alerts'), f=await api('/reports/financial');$('#reportes').innerHTML=`<div class="grid"><div class="stat"><b>${money(f.ingresos)}</b><span>Ingresos hoy</span></div><div class="stat"><b>${money(f.egresos)}</b><span>Egresos hoy</span></div><div class="stat"><b>${money(f.ganancia)}</b><span>Ganancia aproximada</span></div></div><br><div class="card"><h3>Reportes PDF</h3><p class="muted">Seleccione un periodo para previsualizar o descargar el reporte de ventas.</p><div class="report-actions"><select id="reportType"><option value="diario">Diario</option><option value="semanal">Semanal</option><option value="mensual">Mensual</option></select><button onclick="previewReport()">Previsualizar PDF</button><button onclick="downloadReport()">Descargar PDF</button></div><iframe id="pdfPreview" class="pdf-preview" title="Previsualización de reporte" hidden></iframe></div><br><div class="card alert"><h3>Productos con alerta</h3>${table(a.map(x=>({...x,dias:x.fecha_vencimiento?daysLeft(x.fecha_vencimiento)+' días':'-',motivo:(x.stock<=x.stock_minimo?'Stock bajo ':'')+(x.fecha_vencimiento&&daysLeft(x.fecha_vencimiento)<=30?'Por vencer':'' )})),[['Producto','nombre'],['Stock','stock'],['Mínimo','stock_minimo'],['Vence','fecha_vencimiento'],['Días','dias'],['Motivo','motivo']])}</div>`}
async function getReportBlob(download=false){const type=$('#reportType')?.value||'diario';const r=await fetch(`${API}/reports/period/pdf?type=${type}${download?'&download=1':''}`,{headers:{Authorization:'Bearer '+token}}); if(!r.ok) throw new Error('No se pudo generar el reporte'); return {blob:await r.blob(),type};}
async function previewReport(){try{const {blob}=await getReportBlob(false);const url=URL.createObjectURL(blob);const frame=$('#pdfPreview');frame.src=url;frame.hidden=false;}catch(e){alert(e.message)}}
async function downloadReport(){try{const {blob,type}=await getReportBlob(true);const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`reporte-${type}-dona-maria.pdf`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){alert(e.message)}}
start();
