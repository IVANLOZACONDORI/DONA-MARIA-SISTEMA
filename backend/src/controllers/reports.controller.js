const db=require('../config/db');
const PDFDocument=require('pdfkit');
function periodWhere(type){
  if(type==='semanal') return "fecha >= date_trunc('week', current_date) and fecha < date_trunc('week', current_date) + interval '7 days'";
  if(type==='mensual') return "fecha >= date_trunc('month', current_date) and fecha < date_trunc('month', current_date) + interval '1 month'";
  return "fecha::date=current_date";
}
function title(type){return type==='semanal'?'Reporte semanal':type==='mensual'?'Reporte mensual':'Reporte diario'}
exports.dashboard=async(req,res)=>{ const [prod,low,soon,today,month,top]=await Promise.all([db.query('select count(*) total from products'),db.query('select count(*) total from products where stock<=stock_minimo'),db.query("select count(*) total from products where fecha_vencimiento is not null and fecha_vencimiento between current_date and current_date + interval '30 days'"),db.query(`select coalesce(sum(total),0) total from sales where fecha::date=current_date`),db.query(`select coalesce(sum(total),0) total from sales where date_trunc('month',fecha)=date_trunc('month',current_date)`),db.query(`select p.nombre, sum(d.cantidad) cantidad from sale_details d join products p on p.id=d.product_id group by p.nombre order by cantidad desc limit 5`)]); res.json({productos:+prod.rows[0].total,alertas:+low.rows[0].total + +soon.rows[0].total,ventasHoy:+today.rows[0].total,ventasMes:+month.rows[0].total,top:top.rows}); };
exports.financial=async(req,res)=>{ const r=await db.query(`select current_date fecha, coalesce((select sum(total) from sales where fecha::date=current_date),0) ingresos, coalesce((select sum(monto) from expenses where fecha=current_date),0) egresos`); res.json({...r.rows[0],ganancia:Number(r.rows[0].ingresos)-Number(r.rows[0].egresos)}); };
exports.period=async(req,res)=>{ const type=req.query.type||'diario'; const where=periodWhere(type); const [summary,sales,top,payments]=await Promise.all([
  db.query(`select coalesce(sum(total),0) ventas, count(*) transacciones from sales where ${where}`),
  db.query(`select id, fecha, total, pago, cambio, payment_method from sales where ${where} order by fecha desc`),
  db.query(`select p.nombre, sum(d.cantidad) cantidad, sum(d.subtotal) total from sale_details d join products p on p.id=d.product_id join sales s on s.id=d.sale_id where ${where} group by p.nombre order by cantidad desc limit 10`),
  db.query(`select payment_method, count(*) transacciones, coalesce(sum(total),0) total from sales where ${where} group by payment_method order by payment_method`)
]); res.json({type,title:title(type),generatedAt:new Date(),summary:summary.rows[0],sales:sales.rows,top:top.rows,payments:payments.rows}); };
exports.periodPdf=async(req,res)=>{ const type=req.query.type||'diario'; const where=periodWhere(type); const [summary,sales,top,payments]=await Promise.all([
  db.query(`select coalesce(sum(total),0) ventas, count(*) transacciones from sales where ${where}`),
  db.query(`select s.id, to_char(s.fecha,'DD/MM/YYYY HH24:MI') fecha, s.total, s.payment_method, u.nombre usuario from sales s left join users u on u.id=s.user_id where ${where} order by s.fecha desc`),
  db.query(`select p.nombre, sum(d.cantidad) cantidad, sum(d.subtotal) total from sale_details d join products p on p.id=d.product_id join sales s on s.id=d.sale_id where ${where} group by p.nombre order by cantidad desc limit 10`),
  db.query(`select payment_method, count(*) transacciones, coalesce(sum(total),0) total from sales where ${where} group by payment_method order by payment_method`)
]);
  const doc=new PDFDocument({margin:36,size:'A4'}); const filename=`reporte-${type}-dona-maria.pdf`; res.setHeader('Content-Type','application/pdf'); res.setHeader('Content-Disposition',`${req.query.download?'attachment':'inline'}; filename="${filename}"`); doc.pipe(res);
  const orange='#ff5a10', red='#f8312f', ink='#17212b', muted='#6b7280', line='#f1dfd1', soft='#fff4ec';
  const logoPath=require('path').join(__dirname,'../../../frontend/assets/logo-dm.png');
  function box(x,y,w,h){doc.roundedRect(x,y,w,h,10).lineWidth(1).strokeColor(line).fillAndStroke('#fffaf7',line)}
  function tableHeader(y,cols){doc.rect(36,y,523,24).fill(soft); doc.fillColor('#8a3600').fontSize(8).font('Helvetica-Bold'); let x=42; cols.forEach(c=>{doc.text(c.t,x,y+8,{width:c.w}); x+=c.w;}); doc.strokeColor(line).rect(36,y,523,24).stroke();}
  try{doc.image(logoPath,36,32,{width:64,height:64});}catch(e){}
  doc.fillColor(orange).font('Helvetica-Bold').fontSize(22).text('Tienda Doña María',112,38);
  doc.fillColor(muted).font('Helvetica').fontSize(10).text('Compra en Mi Barrio · Cel. 71234567 · Mercado Kollasuyo, Puesto N.º 117 - La Paz',112,66,{width:330});
  doc.roundedRect(430,34,128,58,12).fillAndStroke('#fff7ef','#ffb36e'); doc.fillColor('#8a3600').font('Helvetica-Bold').fontSize(9).text('REPORTE',445,48,{width:98,align:'center'}); doc.fillColor(ink).fontSize(16).text(title(type).toUpperCase(),438,63,{width:112,align:'center'});
  doc.moveTo(36,112).lineTo(559,112).strokeColor(orange).lineWidth(2).stroke();
  const sum=summary.rows[0]; const y0=126; box(36,y0,160,58); box(216,y0,160,58); box(396,y0,163,58);
  doc.fillColor(muted).fontSize(9).font('Helvetica-Bold').text('VENTAS TOTALES',50,y0+12); doc.fillColor(red).fontSize(18).text(`Bs. ${Number(sum.ventas||0).toFixed(2)}`,50,y0+29);
  doc.fillColor(muted).fontSize(9).text('TRANSACCIONES',230,y0+12); doc.fillColor(ink).fontSize(18).text(String(sum.transacciones||0),230,y0+29);
  doc.fillColor(muted).fontSize(9).text('GENERADO',410,y0+12); doc.fillColor(ink).fontSize(10).font('Helvetica').text(new Date().toLocaleString('es-BO'),410,y0+32,{width:130});
  let y=206; doc.fillColor(orange).font('Helvetica-Bold').fontSize(13).text('Métodos de pago',36,y); y+=20; tableHeader(y,[{t:'Método',w:170},{t:'Transacciones',w:130},{t:'Total',w:150}]); y+=24; doc.font('Helvetica').fillColor(ink).fontSize(9);
  if(!payments.rows.length){doc.text('Sin pagos registrados en este periodo.',42,y+10); y+=30;} else payments.rows.forEach(p=>{doc.rect(36,y,523,24).strokeColor(line).stroke(); doc.text(p.payment_method.toUpperCase(),42,y+8,{width:170}); doc.text(String(p.transacciones),212,y+8,{width:130}); doc.text(`Bs. ${Number(p.total).toFixed(2)}`,342,y+8,{width:150}); y+=24;});
  y+=18; doc.fillColor(orange).font('Helvetica-Bold').fontSize(13).text('Productos más vendidos',36,y); y+=20; tableHeader(y,[{t:'Producto',w:270},{t:'Cantidad',w:100},{t:'Total',w:130}]); y+=24; doc.font('Helvetica').fillColor(ink).fontSize(9);
  if(!top.rows.length){doc.rect(36,y,523,26).strokeColor(line).stroke(); doc.text('Sin ventas registradas en este periodo.',42,y+9); y+=30;} else top.rows.forEach(p=>{if(y>730){doc.addPage(); y=50;} doc.rect(36,y,523,24).strokeColor(line).stroke(); doc.text(p.nombre,42,y+8,{width:270}); doc.text(String(p.cantidad),312,y+8,{width:100}); doc.text(`Bs. ${Number(p.total).toFixed(2)}`,412,y+8,{width:130}); y+=24;});
  y+=18; if(y>690){doc.addPage(); y=50;} doc.fillColor(orange).font('Helvetica-Bold').fontSize(13).text('Detalle de ventas',36,y); y+=20; tableHeader(y,[{t:'Factura',w:70},{t:'Fecha',w:105},{t:'Método',w:75},{t:'Cajero',w:150},{t:'Total',w:90}]); y+=24; doc.font('Helvetica').fillColor(ink).fontSize(8.5);
  if(!sales.rows.length){doc.rect(36,y,523,26).strokeColor(line).stroke(); doc.text('Sin ventas registradas.',42,y+9); y+=30;} else sales.rows.forEach(s=>{if(y>760){doc.addPage(); y=50; tableHeader(y,[{t:'Factura',w:70},{t:'Fecha',w:105},{t:'Método',w:75},{t:'Cajero',w:150},{t:'Total',w:90}]); y+=24;} doc.rect(36,y,523,24).strokeColor(line).stroke(); doc.text(String(s.id).padStart(6,'0'),42,y+8,{width:70}); doc.text(s.fecha,112,y+8,{width:105}); doc.text(s.payment_method.toUpperCase(),217,y+8,{width:75}); doc.text(s.usuario||'-',292,y+8,{width:150}); doc.text(`Bs. ${Number(s.total).toFixed(2)}`,442,y+8,{width:90}); y+=24;});
  doc.fillColor(muted).fontSize(8).text('Reporte generado por el Sistema de Inventario y Ventas Doña María.',36,800,{align:'center',width:523});
  doc.end(); };
