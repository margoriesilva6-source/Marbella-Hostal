const ROOMS=[201,205,206,207,208,209,301,302,303,304,305,401,402,403,404,405,406,407,408];
const KEY='marbellaLuxuryRecords_v1';
let store=loadStore(), currentRoom=null;
const $=id=>document.getElementById(id);
const money=n=>'S/ '+Number(n||0).toFixed(2);
const todayISO=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const fmtDate=s=>s?new Date(s+'T12:00:00').toLocaleDateString('es-PE',{day:'2-digit',month:'2-digit',year:'numeric'}):'';
function loadStore(){try{return JSON.parse(localStorage.getItem(KEY))||{days:{}}}catch(e){return {days:{}}}}
function persist(){localStorage.setItem(KEY,JSON.stringify(store))}
function blankDay(){return {rooms:{},expenses:[],shift:'Día',savedAt:null}}
function getDay(date=$('workDate').value){if(!store.days[date])store.days[date]=blankDay();return store.days[date]}
function activeDay(){return getDay()}
function sums(day){const income=Object.values(day.rooms||{}).reduce((a,r)=>a+Number(r.amount||0),0);const expenses=(day.expenses||[]).reduce((a,e)=>a+Number(e.amount||0),0);return {income,expenses,net:income-expenses}}
function init(){
 $('workDate').value=todayISO();$('weekDate').value=todayISO();$('today').textContent=new Date().toLocaleDateString('es-PE',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 document.querySelectorAll('.navbtn').forEach(b=>b.onclick=()=>{document.querySelectorAll('.navbtn').forEach(x=>x.classList.remove('selected'));document.querySelectorAll('.page').forEach(x=>x.classList.remove('visible'));b.classList.add('selected');$(b.dataset.page).classList.add('visible');if(b.dataset.page==='history')renderHistory();if(b.dataset.page==='reports')renderWeek(false)});
 $('workDate').onchange=renderAll;$('shift').onchange=()=>{activeDay().shift=$('shift').value;persist();renderAll()};
 $('expenseForm').onsubmit=addExpense;$('saveDay').onclick=saveDay;$('showReceipt').onclick=()=>{renderReceipt();$('receiptDialog').showModal()};
 $('makeWeek').onclick=()=>renderWeek(true);$('backup').onclick=backup;
 $('printReceipt').onclick=()=>window.print();$('printWeek').onclick=()=>window.print();
 $('clearDay').onclick=()=>{$('workDate').value=todayISO();renderAll()};
 $('releaseRoom').onclick=releaseRoom;
 document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
 $('roomForm').onsubmit=saveGuest;
renderAll();
}
function renderAll(){const d=activeDay();$('shift').value=d.shift||'Día';renderRooms();renderExpenses();renderStats();$('saveStatus').textContent=d.savedAt?'Hoja guardada · '+new Date(d.savedAt).toLocaleString('es-PE'):'Los cambios se guardan en este dispositivo.';persist()}
function renderStats(){const s=sums(activeDay());$('income').textContent=money(s.income);$('expenses').textContent=money(s.expenses);$('net').textContent=money(s.net)}
function renderRooms(){const target=$('rooms');target.innerHTML='';[[1,ROOMS.filter(x=>String(x).startsWith('2'))],[2,ROOMS.filter(x=>String(x).startsWith('3'))],[3,ROOMS.filter(x=>String(x).startsWith('4'))]].forEach(([floor,nums])=>{const sec=document.createElement('div');sec.className='floor';sec.innerHTML=`<h3>PISO ${floor}</h3><div class="room-grid"></div>`;const grid=sec.querySelector('.room-grid');nums.forEach(n=>{const r=activeDay().rooms[n],btn=document.createElement('button');btn.className='room'+(r?' is-occupied':'');btn.innerHTML=`<b>HAB ${n}</b><span>${r?'● Ocupada':'● Libre'}</span>`;btn.onclick=()=>openRoom(n);grid.appendChild(btn)});target.appendChild(sec)})}
function renderExpenses(){const el=$('expenseRows'),arr=activeDay().expenses||[];el.innerHTML=arr.length?'':'<div class="empty">Aún no hay gastos registrados.</div>';arr.forEach((e,i)=>{const row=document.createElement('div');row.className='record';row.innerHTML=`<div><b>${escapeHtml(e.concept)}</b><small>${e.method} · ${e.time||''}</small></div><strong>${money(e.amount)}</strong><button class="remove" title="Eliminar">×</button>`;row.querySelector('button').onclick=()=>{if(confirm('¿Eliminar este gasto?')){arr.splice(i,1);persist();renderAll()}};el.appendChild(row)})}
function addExpense(ev){ev.preventDefault();const concept=$('expenseConcept').value.trim(),amount=Number($('expenseValue').value);if(!concept||amount<=0)return;activeDay().expenses.push({concept,amount,method:$('expenseMethod').value,time:new Date().toLocaleTimeString('es-PE',{hour:'2-digit',minute:'2-digit'})});$('expenseForm').reset();persist();renderAll()}
function openRoom(n){currentRoom=n;const r=activeDay().rooms[n];$('roomNumber').value=n;$('roomTitle').textContent='Habitación '+n;$('roomState').textContent=r?'Ocupada · '+r.name:'Habitación libre';$('guestName').value=r?.name||'';$('guestDni').value=r?.dni||'';$('guestPhone').value=r?.phone||'';$('guestAmount').value=r?.amount??'';$('guestMethod').value=r?.method||'Efectivo';$('guestName').required=true;$('roomDialog').showModal()}
function saveGuest(ev){ev.preventDefault();const n=$('roomNumber').value,name=$('guestName').value.trim(),amount=Number($('guestAmount').value);if(!name||amount<=0){alert('Completa el nombre y un monto válido.');return}activeDay().rooms[n]={name,dni:$('guestDni').value.trim(),phone:$('guestPhone').value.trim(),amount,method:$('guestMethod').value,time:new Date().toLocaleTimeString('es-PE',{hour:'2-digit',minute:'2-digit'})};persist();$('roomDialog').close();renderAll()}
function releaseRoom(){const n=$('roomNumber').value;if(confirm('¿Liberar la habitación '+n+'? El ingreso registrado de esta hoja se eliminará.')){delete activeDay().rooms[n];persist();$('roomDialog').close();renderAll()}}
function saveDay(){const d=activeDay();d.shift=$('shift').value;d.savedAt=new Date().toISOString();persist();$('saveStatus').textContent='✓ Hoja guardada correctamente.';renderHistory();alert('Hoja del día guardada. Puedes consultarla en “Historial”.')}
function receiptHTML(date,day){
 const s=sums(day),rooms=Object.entries(day.rooms||{}),expenses=day.expenses||[];
 return `<div class="receipt-paper">
 <div class="receipt-brand"><div class="receipt-monogram">M</div><b>MARBELLA</b><span>HOSTAL · LUXURY</span><h3>BOLETA DE CONTROL DIARIO</h3></div>
 <div class="receipt-meta"><div class="receipt-cell"><small>FECHA</small><b>${fmtDate(date)}</b></div><div class="receipt-cell"><small>TURNO</small><b>${escapeHtml(day.shift||'Día')}</b></div><div class="receipt-cell"><small>DOCUMENTO</small><b>CAJA DIARIA</b></div></div>
 <div class="receipt-section">01 · INGRESOS POR HABITACIÓN</div>
 <div class="box-table">
 <div class="box-head guest-grid"><span>HAB.</span><span>HUÉSPED</span><span>DNI</span><span>CELULAR</span><span>MONTO</span></div>
 ${rooms.length?rooms.map(([n,r])=>`<div class="box-row guest-grid"><b>${n}</b><span>${escapeHtml(r.name)}</span><span>${escapeHtml(r.dni||'—')}</span><span>${escapeHtml(r.phone||'—')}</span><b>${money(r.amount)}</b></div>`).join(''):'<div class="box-row"><span class="empty-cell">No se registraron ingresos este día.</span></div>'}
 </div>
 <div class="total-box"><span>TOTAL DE INGRESOS</span><b>${money(s.income)}</b></div>
 <div class="receipt-section">02 · GASTOS Y PAGOS DEL DÍA</div>
 <div class="box-table">
 <div class="box-head expense-grid"><span>CONCEPTO</span><span>MEDIO DE PAGO</span><span>MONTO</span></div>
 ${expenses.length?expenses.map(e=>`<div class="box-row expense-grid"><span>${escapeHtml(e.concept)}</span><span>${escapeHtml(e.method)}</span><b>${money(e.amount)}</b></div>`).join(''):'<div class="box-row"><span class="empty-cell">No se registraron gastos este día.</span></div>'}
 </div>
 <div class="total-box"><span>TOTAL DE GASTOS</span><b>${money(s.expenses)}</b></div>
 <div class="net-box"><div><small>RESUMEN DEL DÍA</small><span>Ingresos ${money(s.income)} − Gastos ${money(s.expenses)}</span></div><div class="net-value"><small>SALDO NETO</small><b>${money(s.net)}</b></div></div>
 <div class="receipt-footer"><span>Documento interno de control administrativo</span><span>MARBELLA HOSTAL · LUXURY</span></div>
 <div class="receipt-sign"><span>RESPONSABLE DE CAJA</span><span>ADMINISTRACIÓN</span></div>
 </div>`;
}
function renderReceipt(){const date=$('workDate').value,day=activeDay();$('receiptPaper').innerHTML=receiptHTML(date,day)}
function weekDates(date){const d=new Date(date+'T12:00:00'),day=d.getDay(),diff=day===0?-6:1-day;d.setDate(d.getDate()+diff);return Array.from({length:7},(_,i)=>{const x=new Date(d);x.setDate(d.getDate()+i);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`})}
function renderWeek(open=true){const dates=weekDates($('weekDate').value||todayISO()),days=dates.map(date=>({date,day:store.days[date]||blankDay()}));const totals=days.reduce((a,x)=>{const s=sums(x.day);a.income+=s.income;a.expenses+=s.expenses;a.net+=s.net;return a},{income:0,expenses:0,net:0});const content=`<div class="receipt-paper"><div class="receipt-brand"><b>MARBELLA</b><span>HOSTAL · LUXURY</span><h3>RESUMEN SEMANAL · 7 DÍAS</h3></div><div class="receipt-meta"><span>Del ${fmtDate(dates[0])}</span><span>Al ${fmtDate(dates[6])}</span></div><table class="receipt-table"><thead><tr><th>Día / fecha</th><th>Ingresos</th><th>Gastos</th><th>Saldo</th></tr></thead><tbody>${days.map(x=>{const s=sums(x.day);return `<tr><td>${new Date(x.date+'T12:00:00').toLocaleDateString('es-PE',{weekday:'short',day:'2-digit',month:'2-digit'})}</td><td>${money(s.income)}</td><td>${money(s.expenses)}</td><td>${money(s.net)}</td></tr>`}).join('')}</tbody></table><div class="receipt-total"><b>Total ingresos de la semana</b><b>${money(totals.income)}</b></div><div class="receipt-total"><b>Total gastos de la semana</b><b>${money(totals.expenses)}</b></div><div class="receipt-total final"><span>SALDO NETO SEMANAL</span><span>${money(totals.net)}</span></div><p style="font-size:9px;color:#788184;text-align:center;margin-top:16px">Incluye los movimientos guardados en este dispositivo para las siete fechas.</p><div class="receipt-sign"><span>Firma de recepción</span><span>Administración</span></div></div>`;const bundle=content+days.map(x=>receiptHTML(x.date,x.day)).join('');$('weekResult').innerHTML=`<div class="card"><div class="week-grid">${days.map(x=>{const s=sums(x.day);return `<div class="week-day"><b>${new Date(x.date+'T12:00:00').toLocaleDateString('es-PE',{weekday:'short',day:'2-digit'})}</b><strong>${money(s.net)}</strong><small>Ing. ${money(s.income)}<br>Gast. ${money(s.expenses)}</small></div>`}).join('')}</div><div class="week-totals"><div><span>Ingresos</span><b>${money(totals.income)}</b></div><div><span>Gastos</span><b>${money(totals.expenses)}</b></div><div><span>Saldo neto</span><b>${money(totals.net)}</b></div></div><button id="openWeek" class="btn navy full">Ver hoja semanal imprimible</button></div>`;$('openWeek').onclick=()=>{$('weekPaper').innerHTML=bundle;$('weekDialog').showModal()};if(open){$('weekPaper').innerHTML=bundle;$('weekDialog').showModal()}}
function renderHistory(){const el=$('historyRows'),items=Object.entries(store.days).filter(([d,v])=>v.savedAt).sort((a,b)=>b[0].localeCompare(a[0]));el.innerHTML=items.length?'':'<div class="empty">Todavía no has guardado hojas diarias.</div>';items.forEach(([date,day])=>{const s=sums(day),row=document.createElement('div');row.className='history-item';row.innerHTML=`<div><b>${fmtDate(date)} · Turno ${escapeHtml(day.shift||'Día')}</b><small>Ingresos ${money(s.income)} · Gastos ${money(s.expenses)} · Saldo ${money(s.net)}</small></div><div class="history-actions"><button class="view">Ver boleta</button><button class="edit">Editar día</button><button class="delete">Borrar</button></div>`;row.querySelector('.view').onclick=()=>{$('workDate').value=date;renderAll();renderReceipt();$('receiptDialog').showModal()};row.querySelector('.edit').onclick=()=>{$('workDate').value=date;document.querySelector('[data-page="daily"]').click();renderAll()};
 row.querySelector('.delete').onclick=()=>{if(confirm('¿Eliminar definitivamente la boleta y los movimientos de '+fmtDate(date)+'? Esta acción no se puede deshacer.')){delete store.days[date];persist();renderHistory();if($('workDate').value===date)renderAll()}};
 el.appendChild(row)})}
function backup(){const blob=new Blob([JSON.stringify(store,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='respaldo-marbella-'+todayISO()+'.json';a.click();URL.revokeObjectURL(a.href)}
function escapeHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
init();
