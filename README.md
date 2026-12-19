
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Magic Bubbles</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#101114;color:white;font-family:Arial,sans-serif}
header{padding:22px;background:#191b20;border-bottom:3px solid #ff8b24}
.logo{font-size:26px;color:#ff8b24;font-weight:bold}
.sub{color:#aaa;font-size:12px;margin-top:7px}
main{max-width:900px;margin:auto;padding:20px}
.panel{background:#202229;border:1px solid #373941;border-radius:15px;padding:22px;margin:20px 0}
h2{font-size:21px}
input{width:100%;padding:15px;margin:9px 0 17px;background:#101114;border:1px solid #444;color:white;border-radius:9px;font-size:16px}
button{width:100%;padding:15px;border:0;border-radius:9px;background:#ff8b24;color:#111;font-weight:bold;font-size:16px}
button:disabled{opacity:.6}
.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
.card{background:#202229;border:1px solid #373941;padding:20px;border-radius:13px}
.card span{color:#aaa;font-size:13px}
.number{font-size:27px;margin-top:12px;color:#ff8b24}
.hidden{display:none}
#message{color:#ffb36d;font-size:14px;line-height:1.6}
.small{color:#aaa;font-size:12px}
</style>
</head>
<body>
<header>
 <div class="logo">MAGIC BUBBLES</div>
 <div class="sub">CAR WASH MANAGEMENT SYSTEM</div>
</header>

<main>
 <section id="login" class="panel">
  <h2>تسجيل دخول المدير</h2>
  <p class="small">مرحباً بك في نظام ماجيك بابلز</p>
  <form id="loginForm">
   <label>رقم الهاتف</label>
   <input id="phone" type="tel" value="+96599899005" required>
   <label>كلمة المرور</label>
   <input id="password" type="password" placeholder="كلمة المرور" required>
   <button id="loginBtn" type="submit">تسجيل الدخول</button>
  </form>
  <p id="message"></p>
 </section>

 <section id="dashboard" class="hidden">
  <h2>لوحة تحكم المدير</h2>
  <p id="welcome">مرحباً بك</p>
  <div class="grid">
   <div class="card"><span>إجمالي الطلبات</span><div class="number" id="orders">0</div></div>
   <div class="card"><span>العملاء</span><div class="number" id="customers">0</div></div>
   <div class="card"><span>الموظفون</span><div class="number" id="workers">0</div></div>
   <div class="card"><span>إجمالي المدفوعات</span><div class="number" id="revenue">0.000 د.ك</div></div>
  </div>
  <div class="panel">
   <h2>إدارة النظام</h2>
   <p>🚘 إدارة الطلبات</p>
   <p>👥 إدارة العملاء</p>
   <p>🧑‍🔧 إدارة الموظفين</p>
   <p>📦 الاشتراكات</p>
   <p>💳 المدفوعات</p>
   <p>📊 التقارير</p>
  </div>
  <button id="logoutBtn">تسجيل الخروج</button>
 </section>
</main>

<script type="module">
import { createClient } from
'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL =
'https://ifjmkuysgegjivgrxwzd.supabase.co';

const SUPABASE_KEY =
'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imlmam1rdXlzZ2Vnaml2Z3J4d3pkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2NTg4NzQsImV4cCI6MjExMzIzNDg3NH0.P_P6OYpdIwuOH9liXDj4LVsW5DFEnIdEZfL1mms3CCQ';

const db = createClient(SUPABASE_URL,SUPABASE_KEY);

const login = document.getElementById('login');
const dashboard = document.getElementById('dashboard');
const message = document.getElementById('message');

async function showDashboard(user){
 const {data:profile,error} = await db
  .from('admin_profiles')
  .select('full_name,role')
  .eq('id',user.id)
  .single();

 if(error || !profile || profile.role !== 'admin'){
  await db.auth.signOut();
  login.classList.remove('hidden');
  dashboard.classList.add('hidden');
  message.textContent='هذا الحساب غير مسجل كمدير.';
  return;
 }

 login.classList.add('hidden');
 dashboard.classList.remove('hidden');
 document.getElementById('welcome').textContent=
 'مرحباً '+profile.full_name;

 await loadStats();
}

async function loadStats(){
 const count = async(table)=>{
  const {count,error}=await db
   .from(table).select('*',{count:'exact',head:true});
  if(error) throw error;
  return count ?? 0;
 };

 try{
  const [orders,customers,workers] = await Promise.all([
   count('wash_orders'),
   count('customers'),
   count('workers')
  ]);

  document.getElementById('orders').textContent=orders;
  document.getElementById('customers').textContent=customers;
  document.getElementById('workers').textContent=workers;

  const {data:payments,error}=await db
   .from('payments').select('amount');

  if(error) throw error;

  const total=(payments || []).reduce(
   (sum,p)=>sum+Number(p.amount || 0),0
  );

  document.getElementById('revenue').textContent=
   total.toFixed(3)+' د.ك';

 }catch(error){
  console.error(error);
  message.textContent='تعذر تحميل بعض الإحصائيات. تحقق من صلاحيات قاعدة البيانات.';
 }
}

document.getElementById('loginForm')
.addEventListener('submit',async(e)=>{
 e.preventDefault();
 const btn=document.getElementById('loginBtn');
 btn.disabled=true;
 btn.textContent='جاري التحقق...';
 message.textContent='';

 try{
  const {data,error}=await db.auth.signInWithPassword({
   phone:document.getElementById('phone').value.trim(),
   password:document.getElementById('password').value
  });

  if(error) throw error;
  await showDashboard(data.user);

 }catch(error){
  message.textContent='تعذر تسجيل الدخول: '+error.message;
 }finally{
  btn.disabled=false;
  btn.textContent='تسجيل الدخول';
 }
});

document.getElementById('logoutBtn')
.addEventListener('click',async()=>{
 await db.auth.signOut();
 dashboard.classList.add('hidden');
 login.classList.remove('hidden');
});

const {data:{session}}=await db.auth.getSession();
if(session) await showDashboard(session.user);
</script>
</body>
</html>
