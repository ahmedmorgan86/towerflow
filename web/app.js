import {mountMessages} from './resident-messages.js';
import {mountReports} from './reports.js';
import {mountWorkflows} from './workflows.js';
import {mountProfile} from './profile.js';
import {mountCameras,cleanupCameras} from './cameras.js';
import {icon,architecture} from './design.js';

const $=s=>document.querySelector(s), escape=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let lang=localStorage.tfLang||'ar',dark=localStorage.tfDark==='true',me=null,org='',page='dashboard',cache={},busy=false;

const words={
 dashboard:['خزينة وصندوق العمارة','Building Sandok & Dashboard'],properties:['الأبراج والعمارات','Towers & Buildings'],instapay_id:['عنوان إنستاباي InstaPay IPA','InstaPay IPA'],wallet_number:['رقم المحفظة الإلكترونية (فودافون كاش / وي)','E-Wallet Mobile'],occupancy_state:['حالة إشغال الوحدة','Occupancy State'],units:['الشقق والوحدات','Apartments & Units'],
 residing:['مشغولة ومقيمة 🟢','Residing (Occupied)'],closed:['مغلقة 🟡','Closed'],finishing:['تحت التشطيب 🔵','Under Finishing'],resident_phone:['هاتف الساكن (واتساب)','Resident WhatsApp Phone'],
 parties:['الملاك والشاغلون','Residents & Owners'],leases:['عقود الوحدات','Units Records'],ownerships:['ملكيات الوحدات','Ownerships'],
 invoices:['المطالبات والمستحقات','Dues & Invoices'],receipts:['سندات القبض','Receipts'],expenses:['مصروفات الصندوق','Sandok Expenses'],
 journals:['دفتر اليومية','Journal'],accounts:['دليل الحسابات','Accounts'],tickets:['الصيانة والخدمات','Maintenance'],
 assets:['الأصول','Assets'],technicians:['الفنيون','Technicians'],reports:['التقارير المالية','Financial Reports'],
 announcements:['إعلانات وإشعارات السكان','Announcements'],notifications:['الإشعارات','Notifications'],
 audit_logs:['سجل التدقيق','Audit trail'],members:['المستخدمون والصلاحيات','Members & roles'],settings:['الإعدادات','Settings'],
 portal:['بوابة السكان','Resident portal'],money_accounts:['حسابات الأموال والخزائن','Money Accounts & Cash Boxes'],
 payment_proofs:['إثباتات التحويل','Payment Proofs'],fines:['الغرامات والتأخير','Fines & Late Fees'],
 credit_balances:['الأرصدة الدائنة','Credit Balances'],expense_distributions:['توزيع المصروفات','Expense Distributions'],
 vendor_contracts:['عقود الخدمات والموردين','Vendor Contracts'],budgets:['الميزانيات التقديرية','Budgets'],
 support_tickets:['الدعم الفني','Support Tickets'],cameras:['كاميرات العقار','Building cameras'],quick_collect:['سجّل تحصيل','Quick Collect'],
 quick_expense:['إضافة مصروف','Quick Expense'],quick_proof:['إرسال إثبات دفع','Submit Payment Proof'],
 transfer_funds:['تحويل بين حسابات البرج','Transfer Within Tower'],
 unit_number:['رقم الشقة','Apartment #'],name:['الاسم / المسمى','Name'],address:['العنوان','Address'],kind:['النوع','Type'],property_id:['العقار / البرج','Property / Tower'],
 unit_id:['الشقة / الوحدة','Unit'],party_id:['الساكن / المالك','Resident / Owner'],floor:['الطابق','Floor'],area:['المساحة م²','Area m²'],
 status:['الحالة','Status'],email:['البريد الإلكتروني','Email'],phone:['الهاتف','Phone'],start_date:['بداية العقد','Start date'],
 end_date:['نهاية العقد','End date'],rent:['المبلغ الشهري','Monthly Fee'],share:['نسبة الملكية %','Ownership %'],code:['الكود','Code'],
 specialty:['التخصص','Specialty'],serial:['الرقم التسلسلي','Serial'],next_service:['الصيانة القادمة','Next service'],
 title:['العنوان','Title'],description:['الوصف','Description'],priority:['الأولوية','Priority'],
 technician_id:['الفني المسؤول','Technician'],asset_id:['الأصل','Asset'],body:['المحتوى','Body'],
 number:['رقم المطالبة','Invoice number'],amount:['المبلغ','Amount'],due_date:['تاريخ الاستحقاق','Due date'],
 reference:['رقم المرجع / الإيصال','Reference No'],received_on:['تاريخ التحصيل','Received on'],created_at:['التاريخ','Date'],
 entry_date:['تاريخ القيد','Entry date'],message:['الرسالة','Message'],entity:['الجدول','Entity'],
 entity_id:['السجل','Record'],action:['الإجراء','Action'],role:['الصلاحية','Role'],debit:['مدين','Debit'],
 credit:['دائن','Credit'],balance:['الرصيد','Balance'],destination:['جهة الحصيلة','Destination'],
 vendor_id:['المورد','Vendor'],service_type:['نوع الخدمة','Service Type'],frequency:['الدورية','Frequency'],
 period:['الفترة','Period'],payment_method:['طريقة الدفع','Payment Method'],ticket_number:['رقم التذكرة','Ticket #'],
 category:['التصنيف','Category'],save:['حفظ','Save'],cancel:['إلغاء','Cancel'],add:['إضافة','Add'],
 edit:['تعديل','Edit'],export:['تصدير CSV','Export CSV'],empty:['لا توجد سجلات بعد. ابدأ بإضافة أول سجل.','No records yet. Add your first record.'],
 loading:['جارٍ التحميل…','Loading…'],saved:['تم الحفظ','Saved'],search:['ابحث في السجلات…','Search records…'],
 logout:['تسجيل الخروج','Sign out'],signin:['تسجيل الدخول','Sign in'],signup:['إنشاء حساب ومؤسسة','Create account & workspace'],
 password:['كلمة المرور (12 حرفًا على الأقل)','Password (at least 12 characters)'],organization:['اسم البرج أو اتحاد الشاغلين','Tower / HOA Name'],
 welcome:['صندوق وخزينة العمارة، بوضوح.','Building Sandok & Management.'],
 subtitle:['إدارة البرج والشقق والتحصيلات في مساحة واحدة مباشرة وسهلة.','Manage your tower, units and collections in one simple place.'],
 draft:['مسودة','Draft'],issued:['صادرة','Issued'],paid:['مدفوعة','Paid'],pending:['قيد المراجعة','Pending'],
 approved:['معتمدة','Approved'],rejected:['مرفوضة','Rejected'],exempt:['معفاة','Exempt'],
 vacant:['مغلقة 🟡','Closed'],occupied:['مشغولة ومقيمة 🟢','Residing'],owned:['تمليك','Owned'],maintenance:['تحت التشطيب 🔵','Under Finishing'],
 active:['نشط','Active'],ended:['منتهٍ','Ended'],open:['مفتوح','Open'],assigned:['مسند','Assigned'],
 in_progress:['جارٍ العمل','In progress'],resolved:['تم الحل','Resolved'],closed:['مغلق','Closed'],
 normal:['عادية','Normal'],urgent:['عاجلة','Urgent'],low:['منخفضة','Low'],high:['مرتفعة','High'],critical:['حرجة','Critical'],
 owner:['مالك','Owner'],tenant:['ساكن','Resident'],vendor:['مورد','Vendor'],asset:['أصل','Asset'],
 liability:['التزام','Liability'],equity:['حقوق ملكية','Equity'],income:['إيراد','Income'],expense:['مصروف','Expense'],
 admin:['مدير برج / مسؤول','Administrator'],manager:['مدير برج','Manager'],accountant:['أمين صندوق','Accountant'],
 technician:['فني صيانة','Technician'],resident:['ساكن / مالك','Resident'],viewer:['مشاهد','Viewer'],posted:['مرحّل','Posted'],
 issue:['إصدار','Issue'],collect:['تسجيل تحصيل','Collect'],approve:['اعتماد','Approve'],
 reject:['رفض','Reject'],exempt_btn:['إعفاء','Exempt'],apply_credit:['سداد من الرصيد الدائن','Settle with credit'],
 cash:['خزنة نقدية','Cash Box'],bank:['حساب بنكي','Bank Account'],wallet:['محفظة إلكترونية','E-Wallet'],
 maintenance_fund:['صندوق الصيانة','Maintenance Fund'],fines_fund:['صندوق الغرامات','Fines Fund']
};

Object.assign(words,{
 collections:['التحصيل الشهري للشقق','Monthly Unit Collections'],resident_messages:['رسائل سكان الأبراج','Resident messages'],platform_owner:['مالك التطبيق','App owner'],
 recurring_charges:['المستحقات الدورية','Recurring charges'],maintenance_plans:['الصيانة الوقائية','Preventive maintenance'],
 accounting_periods:['الفترات المحاسبية','Accounting periods'],profile:['الملف الشخصي','My profile'],
 debit_account:['الحساب المدين','Debit account'],credit_account:['الحساب الدائن','Credit account'],tower:['برج سكني','Tower'],building:['عمارة / مبنى','Building'],payment_channel:['قناة الدفع','Payment Channel'],ownership_type:['نوع الحيازة / الملكية','Ownership type'],rental:['إيجار','Rental'],owned_units:['وحدات تمليك','Owned units'],rented_units:['وحدات مؤجرة','Rented units'],payer_responsibility:['المسؤول عن الدفع','Payer responsibility'],
 bank_transfer:['تحويل بنكي','Bank transfer'],card:['بطاقة دفع إلكتروني','Card'],other:['طريقة أخرى','Other'],
 monthly:['شهري','Monthly'],quarterly:['ربع سنوي','Quarterly'],yearly:['سنوي','Yearly'],annual:['سنوي','Annual'],one_time:['مرة واحدة','One-time'],
 general:['عام','General'],billing:['فواتير ومطالبات','Billing'],accounting:['محاسبة ومالية','Accounting'],technical:['فني وتقني','Technical'],security:['أمن وسلامة','Security'],
 exempted:['معفاة','Exempted'],cancelled:['ملغاة','Cancelled'],
 floors_count:['عدد الطوابق','Floors count'],units_per_floor:['عدد الوحدات بكل طابق','Units per floor'],prefix:['بادئة الترقيم','Prefix'],
 reason:['السبب / المبرر','Reason'],rejection_reason:['سبب الرفض','Rejection reason'],decision:['القرار الإداري','Decision'],
 invoice_id:['رقم الفاتورة','Invoice ID'],amount_to_pay:['المبلغ المستحق للدفع','Amount to pay'],
 bank_name:['اسم البنك','Bank name'],account_number:['رقم الحساب','Account number'],
 advanced:['سجلات ومحاسبة متقدمة','Advanced records']
});

const t=(k)=>words[k]?.[lang==='ar'?0:1]||k;

const schemas={
 properties:['name','address','kind','instapay_id','wallet_number'],
 units:['property_id','unit_number','name','floor','area','occupancy_state','resident_phone'],
 parties:['name','kind','email','phone'],
 leases:['unit_id','party_id','start_date','end_date','rent','status'],
 ownerships:['unit_id','party_id','share'],
 accounts:['code','name','kind'],
 technicians:['name','specialty','phone'],
 assets:['property_id','name','serial','next_service'],
 tickets:['title','description','unit_id','priority','status'],
 announcements:['title','body'],
 invoices:['number','party_id','unit_id','description','amount','due_date'],
 expenses:['description','amount'],
 money_accounts:['property_id','name','kind','bank_name','account_number'],
 payment_proofs:['property_id','unit_id','party_id','amount','payment_method','reference'],
 fines:['property_id','unit_id','party_id','title','amount','destination'],
 vendor_contracts:['property_id','vendor_id','title','service_type','amount','frequency','start_date','end_date'],
 budgets:['property_id','name','period','start_date','end_date'],
 support_tickets:['title','description','category','priority']
};

const optional=new Set(['address','phone','email','area','floor','serial','next_service','asset_id','technician_id','description','bank_name','account_number','instapay_id','wallet_number','resident_phone']);
const relations={property_id:'properties',unit_id:'units',party_id:'parties',asset_id:'assets',technician_id:'technicians',vendor_id:'parties'};
const enums={
 units:{occupancy_state:['residing','closed','finishing']},
 properties:{kind:['tower','building']},
 parties:{kind:['owner','tenant']},
 tickets:{priority:['low','normal','urgent'],status:['open','assigned','in_progress','resolved','closed']},
 payment_proofs:{payment_method:['cash','bank_transfer','wallet','card','other']},
 support_tickets:{category:['general','billing','accounting','technical','security'],priority:['low','normal','high','critical']}
};

const iconNames={
 dashboard:'grid',collections:'wallet',properties:'building',units:'home',parties:'people',leases:'file',ownerships:'home',
 invoices:'file',receipts:'wallet',expenses:'chart',journals:'file',accounts:'chart',tickets:'tool',
 assets:'building',technicians:'people',reports:'chart',portal:'home',recurring_charges:'wallet',
 maintenance_plans:'tool',accounting_periods:'file',resident_messages:'bell',settings:'settings',
 profile:'people',notifications:'bell',announcements:'bell',audit_logs:'shield',members:'people',
 money_accounts:'wallet',payment_proofs:'check',fines:'clock',credit_balances:'wallet',
 expense_distributions:'chart',vendor_contracts:'file',budgets:'chart',support_tickets:'shield',cameras:'shield'
};

const descriptions={
 dashboard:['خزينة وصندوق العمارة، الرصيد، التحصيل الشهري، والمتأخرات.','Building Sandok, treasury balance, monthly dues and arrears.'],
 properties:['إدارة الأبراج والعمارات، إضافة وتعديل وحذف، وبيانات إنستاباي والمحافظ.','Towers management, add, edit, delete, and payment channels.'],
 units:['الشقق والوحدات، الملاك والشاغلون، حالات الإشغال والواتساب.','Units & apartments, occupancy states and direct WhatsApp.'],
 collections:['جدول التحصيل الشهري واشتراكات الصيانة وقنوات الدفع.','Monthly collection dues, maintenance fees and payment channels.'],
 expenses:['تسجيل ومتابعة مصروفات الصندوق (كهرباء، نظافة، أسانسير، صيانة).','Sandok expenses tracking (electricity, cleaning, elevator, repairs).'],
 invoices:['تابع المستحقات، وأصدر المطالبات، وسجّل التحصيل.','Manage your dues, outstanding balances and collections.'],
 payment_proofs:['مراجعة واعتماد إثباتات التحويل المرسلة من السكان.','Review and verify resident payment slips.'],
 tickets:['متابعة بلاغات الصيانة لخدمات ومرافق البرج المشتركة.','Follow every maintenance request from first report to resolution.'],
 reports:['رؤية أوضح لحسابات الصندوق والمصروفات والتحصيل.','A clearer picture of your treasury and collections.'],
 support_tickets:['تواصل مع الدعم الفني وتتبع تذاكرك ومستجداتها.','Contact support and track your inquiries and tickets.'],
  cameras:['عرض كاميرات العقار وإدارة صلاحيات المشاهدة حسب البث المصرّح به.','View building cameras and manage per-camera access.']
};

const localText=(ar,en)=>lang==='ar'?ar:en;
function navigate(next){if(page==='cameras'&&next!=='cameras')cleanupCameras();page=next;cache={};document.body.classList.remove('nav-open');render();}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-go]');if(b)navigate(b.dataset.go);
 const add=e.target.closest('[data-new]');if(add)editor(add.dataset.new);
 const qc=e.target.closest('[data-quick]');if(qc)handleQuickAction(qc.dataset.quick);
});

function emptyState(entity,canAdd=false){
 return `<div class="empty"><span class="empty-icon">${icon(iconNames[entity]||'file',25)}</span><strong>${localText('المساحة جاهزة لبياناتك','Ready for your first record')}</strong><p>${localText('ستظهر سجلاتك هنا فور إضافتها، مع تفاصيلها وحالتها.','Your records will appear here with their details and current status.')}</p>${canAdd?`<button class="primary" data-new="${entity}">${icon('plus',16)}${t('add')} ${t(entity)}</button>`:''}</div>`;
}

const money=n=>new Intl.NumberFormat(lang==='ar'?'ar-EG':'en-GB',{style:'currency',currency:me?.organizations.find(x=>x.id===org)?.currency||'EGP',maximumFractionDigits:2}).format(Number(n||0));
const display=(key,v)=>relations[key]?cache[relations[key]]?.find(x=>x.id===v)?.name||v:t(String(v??''));
async function api(path,options={}){
 const q=org?(path.includes('?')?'&':'?')+'org='+encodeURIComponent(org):'';
 const res=await fetch('/api/'+path+q,{...options,headers:{'Content-Type':'application/json',...options.headers},credentials:'same-origin'});
 const rawText=await res.text();
 let data;
 try{data=rawText?JSON.parse(rawText):{};}catch{data={error:'HTTP '+res.status+': '+(res.statusText||'Server Error')};}
 if(!res.ok)throw new Error(data.error||res.statusText||('HTTP '+res.status));
 return data;
}
function toast(s){$('#toast').textContent=s;$('#toast').style.display='block';setTimeout(()=>$('#toast').style.display='none',4000);}
function theme(){
  document.documentElement.lang=lang;
  document.documentElement.dir=lang==='ar'?'rtl':'ltr';
  document.documentElement.classList.toggle('dark',dark);
  if(dark){document.documentElement.setAttribute('data-theme','dark');}else{document.documentElement.removeAttribute('data-theme');}
  localStorage.tfLang=lang;
  localStorage.tfDark=dark;
}
const brand=()=>`<div class="brand"><img src="/logo.svg" alt="TowerFlow"><span>TowerFlow<span>${localText('إدارة الأبراج وصندوق العمارة','TOWER & SANDOK')}</span></span></div>`;
const toggles=()=>`<button data-global="language" aria-label="${localText('تغيير اللغة','Change language')}">${lang==='ar'?'English':'العربية'}</button><button class="icon-button" data-global="theme" aria-label="${localText('تغيير المظهر','Toggle theme')}">${icon(dark?'sun':'moon',18)}</button>`;

document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-global]');if(!b)return;
 if(b.dataset.global==='language')lang=lang==='ar'?'en':'ar';else dark=!dark;
 theme();if(me)await render();else auth();
});

function auth(register=false){
 theme();document.body.classList.remove('nav-open');
 $('#app').innerHTML=`<main class="auth"><section class="auth-art">${brand()}<div class="auth-story"><div class="eyebrow">${localText('إدارة الأبراج والعمارات · اتحاد الشاغلين','TOWER & SANDOK SYSTEM')}</div><h1>${localText('صندوق وخزينة العمارة.<br>إدارة أسهل وتحصيل أسرع.','Smart Building Management.<br>Simple, direct & effortless.')}</h1><p class="story-desc">${localText('متابعة رصيد الخزينة، اشتراكات الشقق الشهرية، التحصيل اللحظي عبر إنستاباي والمحافظ الإلكترونية، والتواصل المباشر مع الملاك والسكان عبر واتساب.','Manage treasury balance, monthly dues, instant WhatsApp reminders, and InstaPay / E-Wallet payments.')}</p>${architecture()}<div class="auth-benefits"><span>${icon('check',15)}${localText('صندوق وخزينة العمارة','Building Sandok')}</span><span>${icon('check',15)}${localText('إنستاباي ومحافظ ذكية','InstaPay & Wallets')}</span><span>${icon('check',15)}${localText('تواصل واتساب مباشر','Instant WhatsApp')}</span></div><a href="/TowerFlow-latest.apk" download="TowerFlow-v0.10.0.apk" class="auth-app-badge"><span class="live-pulse-dot"></span>${icon('android',16)} <span>${localText('تطبيق أندرويد متاح الآن v0.10.0 (APK)','Native Android APK v0.10.0 Available')}</span></a></div><div class="foot">© Ahmed Morgan ${new Date().getFullYear()} · TowerFlow ${localText('لإدارة الأبراج','Tower Management')}</div></section><section class="auth-main"><div class="auth-mobile-top"><div class="auth-mobile-brand">${brand()}</div><div class="auth-tools">${toggles()}</div></div><div class="auth-stack"><form id="authform"><div class="login-symbol">${icon(register?'building':'shield',22)}</div><h1>${localText(register?'ابدأ مع TowerFlow':'أهلًا بعودتك',register?'Your workspace starts here':'Welcome back')}</h1><p>${localText(register?'أنشئ حسابك لإدارة برجك وصندوق العمارة.':'سجّل دخولك لمتابعة صندوق العمارة والشقق والتحصيلات.',register?'Create an account to manage your tower and sandok.':'Sign in to manage your building and dues.')}</p>${register?`<label>${t('name')}<input name="name" required maxlength="160" autocomplete="name" placeholder="${localText('اسمك الكامل','Your full name')}"></label><label>${t('organization')}<input name="organization" required maxlength="160" autocomplete="organization" placeholder="${localText('اسم البرج أو اتحاد الشاغلين','Tower / HOA Name')}"></label>`:''}<label>${t('email')}<input name="email" type="email" required autocomplete="email" placeholder="name@company.com"></label><label>${localText('كلمة المرور','Password')}<input name="password" type="password" minlength="12" maxlength="128" required autocomplete="${register?'new-password':'current-password'}" placeholder="${localText('12 حرفًا على الأقل','At least 12 characters')}"></label><div class="error" id="autherror" role="alert"></div><button class="primary" type="submit">${t(register?'signup':'signin')}${icon('arrow',17)}</button><div class="auth-divider">${localText('أو','or')}</div><button type="button" class="google-button" id="google-login"><span aria-hidden="true">G</span>${localText('المتابعة باستخدام Google','Continue with Google')}</button><p id="google-note" class="muted" role="status"></p><div class="auth-switch"><span>${localText(register?'لديك حساب بالفعل؟':'ليس لديك حساب بعد؟',register?'Already have an account?':'New to TowerFlow?')}</span><button type="button" class="text-button" id="switchauth">${localText(register?'تسجيل الدخول':'إنشاء حساب',register?'Sign in':'Create an account')}</button></div></form><div class="app-download-card">
  <div class="app-download-row">
    <div class="app-download-content">
      <div class="app-download-icon">${icon('android',22)}</div>
      <div class="app-download-text">
        <div class="app-download-title-row">
          <strong>${localText('تطبيق TowerFlow للأندرويد','TowerFlow Android App')}</strong>
          <span class="app-version-badge">v0.10.0</span>
        </div>
        <small>${localText('تحميل مباشر لمتابعة الصندوق والتحصيل من هاتفك','Direct APK download for Android devices')}</small>
      </div>
    </div>
    <a href="/TowerFlow-latest.apk" download="TowerFlow-v0.10.0.apk" class="app-download-qr" aria-label="${localText('امسح رمز QR لتحميل التطبيق','Scan the QR code to download the app')}">
      <img src="/download-qr.png?v=0.10.0" width="76" height="76" alt="${localText('رمز QR لتحميل تطبيق TowerFlow v0.10.0','QR code to download TowerFlow v0.10.0')}">
    </a>
  </div>
  <a href="/TowerFlow-latest.apk" download="TowerFlow-v0.10.0.apk" class="app-download-btn">
    ${icon('android',17)} <span>${localText('تحميل تطبيق الأندرويد (APK)','Download Android APK')}</span>
  </a>
  <details class="install-guide"><summary>${localText('تعليمات التثبيت وتخطي تحذير الحماية','Installation guide & Play Protect steps')}</summary><div class="install-steps"><p>1. ${localText('عند بدء التنزيل: اختر <b>تنزيل على أي حال (Download anyway)</b>.','When downloading: tap <b>Download anyway</b>.')}</p><p>2. ${localText('عند فتح الملف: اضغط <b>الإعدادات</b> ثم فعّل <b>السماح بتثبيت التطبيقات من هذا المصدر</b>.','When opening: tap <b>Settings</b> and enable <b>Allow from this source</b>.')}</p><p>3. ${localText('إذا ظهر تنبيه Play Protect: اضغط <b>مزيد من التفاصيل (More details)</b> ثم <b>التثبيت على أي حال (Install anyway)</b> — الحزمة أصلية وموقعة بشهادة TowerFlow الرسمية.','If Play Protect warns: tap <b>More details</b> then <b>Install anyway</b> — The APK is clean and officially signed.')}</p><p>4. ${localText('إذا ظهر تعارض في الحزمة (Package conflicts): احذف النسخة القديمة من الهاتف أولاً ثم ثبّت هذه الحزمة.','If you get a package conflict error: uninstall the previous version from your phone first, then install.')}</p></div></details>
</div><div class="auth-meta-footer"><a href="/privacy.html">${localText('الخصوصية وبياناتك','Privacy & your data')}</a><span>·</span><span class="auth-security">${icon('shield',14)}${localText('بيانات مؤسستك معزولة ومحمية','Workspace isolated & encrypted')}</span></div></div></section></main>`;
 api('auth/providers').then(p=>{if(!p.google)$('#google-note')&&( $('#google-note').textContent=localText('الدخول بجوجل غير مفعّل حالياً؛ يمكنك التسجيل بالبريد الإلكتروني.','Google sign-in is not configured yet; email sign-in is available.'));}).catch(()=>{});
 $('#google-login').onclick=()=>{location.href='/api/auth/google/start';};
 const googleError=new URLSearchParams(location.search).get('google_error');if(googleError)$('#autherror').textContent=googleError;
 $('#switchauth').onclick=()=>auth(!register);
 $('#authform').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{await api('auth/'+(register?'register':'login'),{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});await boot();}catch(error){$('#autherror').textContent=error.message;}finally{b.disabled=false;}};
}

function role(){return me?.organizations.find(x=>x.id===org)?.role;}
function baseAllowed(){
 if(role()==='technician')return ['properties','units','tickets','assets','maintenance_plans','announcements','notifications','support_tickets','cameras','profile','settings'];
 if(role()==='resident')return ['portal','invoices','payment_proofs','tickets','announcements','notifications','support_tickets','cameras','profile','settings'];
 return [
   'dashboard','collections','units','properties','expenses','tickets','payment_proofs','reports','cameras',
   'parties','invoices','receipts','announcements','notifications','support_tickets',
   'money_accounts','fines','credit_balances','recurring_charges','maintenance_plans','accounting_periods',
   'assets','technicians','accounts','journals','audit_logs',
   ...(['admin','manager'].includes(role())?['members']:[]),
   'profile','settings'
 ];
}
function allowed(){
 return [...new Set([...baseAllowed(),...(['admin','manager'].includes(role())?['resident_messages']:[])])];
}
async function boot(){
 try{me=await api('me');org=me.organizations.some(x=>x.id===localStorage.tfOrg)?localStorage.tfOrg:me.organizations[0]?.id||'';if(role()==='resident')page='portal';await render();}catch{me=null;auth();}
}
async function rows(entity){return cache[entity]=await api(entity);}
function head(title,action=''){
 const desc=descriptions[page]?.[lang==='ar'?0:1]||localText('إدارة واضحة لكل التفاصيل، في مكان واحد.','Every detail, organized in one place.');
 return `<div class="pagehead"><div><h1>${escape(title)}</h1><p>${escape(desc)}</p></div>${action?`<div class="actions">${action}</div>`:''}</div>`;
}

function moreGroups(){
 const available = allowed();
 const isRes = role() === 'resident';
 if (isRes) {
   return [{
     title: localText('خدمات الساكن والحساب','Resident Services'),
     items: [
       ['portal', localText('الرئيسية','Home'), 'home'],
       ['invoices', localText('مستحقاتي والفواتير','My Invoices'), 'wallet'],
       ['payment_proofs', localText('إثباتات السداد','Payment Proofs'), 'check'],
       ['tickets', localText('طلبات الصيانة','Maintenance'), 'tool'],
       ['announcements', localText('إعلانات البرج','Announcements'), 'bell'],
       ['cameras', localText('كاميرات العقار','Cameras'), 'shield'],
       ['support_tickets', localText('الدعم الفني','Support'), 'shield'],
       ['notifications', localText('الإشعارات','Notifications'), 'bell'],
       ['profile', localText('الملف الشخصي','Profile'), 'people'],
       ['settings', localText('الإعدادات','Settings'), 'settings']
     ].filter(([k])=>available.includes(k))
   }];
 }
 const groups = [
   {
     title: localText('إدارة البرج والسكان','Tower & Residents'),
     items: [
       ['properties', localText('الأبراج والعمارات','Towers & Buildings'), 'building'],
       ['units', localText('الشقق والوحدات','Units & Condos'), 'home'],
       ['parties', localText('الملاك والشاغلون','Residents & Owners'), 'people'],
       ['collections', localText('التحصيل الشهري','Monthly Collections'), 'wallet'],
       ['payment_proofs', localText('إثباتات التحويل','Payment Proofs'), 'check'],
       ['announcements', localText('إعلانات السكان','Announcements'), 'bell'],
       ['resident_messages', localText('رسائل جماعية للسكان','Resident Broadcasts'), 'bell']
     ]
   },
   {
     title: localText('المالية والمحاسبة','Finance & Accounting'),
     items: [
       ['expenses', localText('مصروفات الصندوق','Sandok Expenses'), 'chart'],
       ['invoices', localText('المطالبات والفواتير','Dues & Invoices'), 'file'],
       ['receipts', localText('سندات القبض','Receipts'), 'wallet'],
       ['money_accounts', localText('الخزائن والحسابات البنكية','Money Accounts'), 'wallet'],
       ['fines', localText('الغرامات والتأخير','Fines'), 'clock'],
       ['credit_balances', localText('الأرصدة الدائنة','Credit Balances'), 'wallet'],
       ['recurring_charges', localText('المستحقات الدورية','Recurring Charges'), 'wallet'],
       ['reports', localText('التقارير المالية','Financial Reports'), 'chart'],
       ['accounts', localText('دليل الحسابات','Accounts'), 'chart'],
       ['journals', localText('دفتر اليومية','Journals'), 'file'],
       ['accounting_periods', localText('الفترات المحاسبية','Accounting Periods'), 'file']
     ]
   },
   {
     title: localText('الصيانة والأمن والنظام','Maintenance, Cameras & System'),
     items: [
       ['tickets', localText('بلاغات الصيانة','Maintenance Tickets'), 'tool'],
       ['maintenance_plans', localText('الصيانة الوقائية','Preventive Maintenance'), 'tool'],
       ['assets', localText('الأصول والمرافق','Assets'), 'building'],
       ['technicians', localText('الفنيون','Technicians'), 'people'],
       ['cameras', localText('كاميرات العقار','Building Cameras'), 'shield'],
       ['members', localText('المستخدمون والصلاحيات','Members & Roles'), 'people'],
       ['support_tickets', localText('الدعم الفني','Support Tickets'), 'shield'],
       ['audit_logs', localText('سجل التدقيق','Audit Trail'), 'shield'],
       ['notifications', localText('الإشعارات','Notifications'), 'bell'],
       ['profile', localText('الملف الشخصي','Profile'), 'people'],
       ['settings', localText('إعدادات المنظومة','Settings'), 'settings']
     ]
   }
 ];
 return groups.map(g=>({...g,items:g.items.filter(([k])=>available.includes(k))})).filter(g=>g.items.length);
}

function appHeader(){
  const available = allowed();
  const isRes = role() === 'resident';
  const mainItems = isRes ? [
    ['portal', localText('الرئيسية','Home'), 'home'],
    ['invoices', localText('مستحقاتي','My Invoices'), 'wallet'],
    ['payment_proofs', localText('إثبات سداد','Submit Proof'), 'check'],
    ['tickets', localText('الصيانة','Maintenance'), 'tool'],
    ['announcements', localText('الإعلانات','Announcements'), 'bell'],
    ['cameras', localText('الكاميرات','Cameras'), 'shield']
  ] : [
    ['dashboard', localText('الرئيسية والصندوق','Dashboard'), 'grid'],
    ['collections', localText('التحصيل الشهري','Collections'), 'wallet'],
    ['units', localText('الشقق','Units'), 'home'],
    ['properties', localText('الأبراج','Towers'), 'building'],
    ['expenses', localText('المصروفات','Expenses'), 'chart'],
    ['tickets', localText('الصيانة','Maintenance'), 'tool'],
    ['payment_proofs', localText('إثباتات التحويل','Proofs'), 'check'],
    ['reports', localText('التقارير','Reports'), 'chart']
  ];
  const visiblePrimary = mainItems.filter(([k])=>available.includes(k));
  const isMoreActive = !visiblePrimary.some(([k])=>k===page);

  return `
    <header class="app-header">
      <div class="app-bar">
        <div class="app-bar-start">
          <div class="app-brand" data-go="${isRes ? 'portal' : 'dashboard'}" role="button" tabindex="0">
            <img src="/logo.svg" alt="TowerFlow" class="app-logo">
            <div class="app-title-wrap">
              <span class="app-title">TowerFlow</span>
              <span class="app-subtitle">${localText('صندوق العمارة وإدارة الأبراج','Tower & Sandok')}</span>
            </div>
          </div>

          <div class="tower-selector-pill">
            <span class="tower-icon">🏢</span>
            <select id="org" aria-label="${t('organization')}">
              ${me.organizations.map(x=>`<option value="${x.id}" ${x.id===org?'selected':''}>${escape(x.name)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="app-bar-end">
          <div class="actions">
            ${toggles()}
            <button class="icon-button notif-bell-btn" data-go="notifications" aria-label="${t('notifications')}" title="${t('notifications')}">${icon('bell',18)}<span class="notif-badge-dot" id="notif-unread-badge" hidden></span></button>
          </div>
          <button class="profile profile-link" data-go="profile">
            <div class="avatar">${me.user.avatar?`<img src="${escape(me.user.avatar)}" alt="">`:escape(me.user.name.slice(0,1))}</div>
            <div class="profile-info">
              <b>${escape(me.user.name)}</b>
              <small>${t(me.user.platform_owner?'platform_owner':role())}</small>
            </div>
          </button>
          <button class="icon-button logout-btn" id="logout" aria-label="${t('logout')}" title="${t('logout')}">${icon('logout',17)}</button>
        </div>
      </div>

      <nav class="app-nav-tabs" aria-label="${localText('التنقل الرئيسي','Main Navigation')}">
        <div class="tabs-scroll-wrap">
          ${visiblePrimary.map(([k, label, ic]) => `
            <button data-page="${k}" class="nav-tab ${k === page ? 'active' : ''}" ${k === page ? 'aria-current="page"' : ''}>
              ${icon(ic, 17)}
              <span>${label}</span>
            </button>
          `).join('')}
          <button type="button" class="nav-tab nav-more-trigger ${isMoreActive ? 'active' : ''}" id="desktop-more-btn" aria-expanded="false">
            ${icon('menu', 17)}
            <span>${localText('كل الأقسام','All Sections')}</span>
          </button>
        </div>
      </nav>
    </header>
  `;
}

function moreDrawer(){
  const groups = moreGroups();
  const isRes = role() === 'resident';
  return `
    <div class="more-drawer-backdrop" id="more-backdrop" hidden></div>
    <aside class="more-drawer" id="more-drawer" aria-label="${localText('قائمة كل الأقسام','All Sections Menu')}" hidden>
      <div class="more-drawer-head">
        <div>
          <strong>${localText('كل أقسام المنظومة','All Platform Sections')}</strong>
          <small>${escape(me.organizations.find(x=>x.id===org)?.name || '')} · ${t(me.user.platform_owner?'platform_owner':role())}</small>
        </div>
        <button type="button" class="icon-button" id="more-close" aria-label="${localText('إغلاق','Close')}">✕</button>
      </div>
      <div class="more-drawer-body">
        ${groups.map(g=>`
          <div class="more-group">
            <div class="more-group-title">${g.title}</div>
            <div class="more-group-grid">
              ${g.items.map(([k, label, ic])=>`
                <button type="button" data-page="${k}" class="more-item ${k===page?'active':''}">
                  ${icon(ic, 17)}
                  <span>${label}</span>
                </button>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
      <div class="more-drawer-foot">
        <button type="button" class="ghost" data-global="language">${lang==='ar'?'English':'العربية'}</button>
        <button type="button" class="ghost" data-global="theme">${dark?localText('☀️ الوضع النهاري','☀️ Light'):localText('🌙 الوضع الليلي','🌙 Dark')}</button>
        <button type="button" class="danger" id="drawer-logout">${icon('logout',16)} ${t('logout')}</button>
      </div>
    </aside>
  `;
}

function bottomNav(){
  const isRes = role() === 'resident';
  const navItems = isRes ? [
    ['portal', localText('الرئيسية','Home'), 'home'],
    ['invoices', localText('مستحقاتي','Invoices'), 'wallet'],
    ['payment_proofs', localText('السداد','Pay'), 'check'],
    ['tickets', localText('الصيانة','Tickets'), 'tool']
  ] : [
    ['dashboard', localText('الرئيسية','Home'), 'grid'],
    ['collections', localText('التحصيل','Collect'), 'wallet'],
    ['units', localText('الشقق','Units'), 'home'],
    ['expenses', localText('المصروفات','Expenses'), 'chart']
  ];
  const primaryKeys = navItems.map(x=>x[0]);
  const moreActive = !primaryKeys.includes(page);
  return `<nav class="mobile-bottom-nav" aria-label="${localText('شريط التنقل السريع','Mobile Navigation')}">
    ${navItems.map(([k, label, ic]) => `
      <button data-page="${k}" class="mobile-bottom-nav-item ${k === page ? 'active' : ''}" ${k === page ? 'aria-current="page"' : ''}>
        ${icon(ic, 19)}
        <span>${label}</span>
      </button>
    `).join('')}
    <button type="button" id="mobile-more-btn" class="mobile-bottom-nav-item ${moreActive ? 'active' : ''}">
      ${icon('menu', 19)}
      <span>${localText('المزيد','More')}</span>
    </button>
  </nav>`;
}

async function render(){
  if(busy)return;busy=true;theme();localStorage.tfOrg=org;
  if(!allowed().includes(page))page=allowed()[0];
  $('#app').innerHTML=`
    <div class="app-shell">
      ${appHeader()}
      <main class="app-main">
        <div class="content-wrap">
          <section id="content" aria-live="polite">
            <div class="loading">${t('loading')}</div>
          </section>
          <footer class="footer">
            <span>© Ahmed Morgan ${new Date().getFullYear()} · TowerFlow</span>
            <span>${localText('إدارة الأبراج وصندوق العمارة','Building Sandok & Management')}</span>
          </footer>
        </div>
      </main>
      ${moreDrawer()}
      ${bottomNav()}
    </div>
  `;
  const setDrawer = (open) => {
    const dr = $('#more-drawer'), bd = $('#more-backdrop'), btn = $('#desktop-more-btn');
    if (dr) dr.hidden = !open;
    if (bd) bd.hidden = !open;
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('drawer-open', open);
  };
  $('#desktop-more-btn')?.addEventListener('click', () => setDrawer($('#more-drawer')?.hidden !== false));
  $('#mobile-more-btn')?.addEventListener('click', () => setDrawer($('#more-drawer')?.hidden !== false));
  $('#more-close')?.addEventListener('click', () => setDrawer(false));
  $('#more-backdrop')?.addEventListener('click', () => setDrawer(false));
  document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{setDrawer(false);navigate(b.dataset.page);});
  document.querySelector('.app-brand')?.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();navigate(e.currentTarget.dataset.go);}});
  $('#org').onchange=e=>{org=e.target.value;cache={};render();};
  const doLogout=async()=>{await api('auth/logout',{method:'POST',body:'{}'});me=null;cache={};auth();};
  $('#logout').onclick=doLogout;
  $('#drawer-logout')?.addEventListener('click', doLogout);
  try{
    if(['dashboard','portal'].includes(page))await dashboard();
    else if(['recurring_charges','maintenance_plans','accounting_periods'].includes(page))await mountWorkflows({api,lang,page,escape,toast,money});
    else if(page==='collections')await collectionsView();else if(page==='reports')await mountReports({api,lang,escape,money});
    else if(page==='resident_messages')await mountMessages({api,lang,escape,toast});
    else if(page==='cameras')await mountCameras({api,lang,escape,toast,org});
    else if(page==='profile')await mountProfile({api,me,lang,escape,toast,onSave:async user=>{me.user=user;lang=user.locale||lang;await render();}});
    else if(page==='settings')settings();
    else if(page==='members')await members();
    else await listing(page);
    updateNotifBadge();
  }catch(e){
    $('#content').innerHTML=head(t(page))+`<div class="notice" role="alert">${escape(e.message)}</div><button id="retry">${localText('إعادة المحاولة','Retry')}</button>`;
    $('#retry').onclick=render;
  }finally{busy=false;}
}

async function updateNotifBadge(){
  const badge = $('#notif-unread-badge');
  if (!badge || !org) return;
  try {
    const list = page === 'notifications' && Array.isArray(cache.notifications) ? cache.notifications : await api('notifications?limit=100');
    const unread = Array.isArray(list) ? list.filter(x => !x.read_at).length : 0;
    badge.hidden = unread === 0;
    badge.textContent = unread > 99 ? '99+' : String(unread);
  } catch {}
}

const normOcc = s => { const v = String(s || 'residing').split(',')[0].trim(); return ['residing','closed','finishing'].includes(v) ? v : 'residing'; };
const cleanRef = r => String(r || '-').replace(/\(([^,)]+),[^)]*\)/g, '($1)');

function occBadgeHtml(occState, compact=false){
 const s = normOcc(occState);
 if (s === 'closed') return `<span class="occ-badge closed">🟡 ${localText('مغلقة','Closed')}</span>`;
 if (s === 'finishing') return `<span class="occ-badge finishing">🔵 ${compact ? localText('تشطيب','Finishing') : localText('تحت التشطيب','Finishing')}</span>`;
 return `<span class="occ-badge residing">🟢 ${compact ? localText('مشغولة','Residing') : localText('مشغولة مقيمة','Residing')}</span>`;
}

function renderUnitCollectionCard(u, month, monthDisplay, allowAssign=false){
 let resDisplay = u.resident_name;
 if (!resDisplay || resDisplay.includes('شاغرة') || resDisplay === 'vacant') {
   resDisplay = localText('مالك الوحدة (تمليك)', 'Unit Owner (Owned)');
 }
 const occState = normOcc(u.occupancy_state);
 const cleanPhone = (u.resident_phone || '').replace(/[^0-9]/g, '');
 const waPhone = cleanPhone.startsWith('0') ? '20' + cleanPhone.substring(1) : cleanPhone;
 const unitLabel = u.unit_number || u.unit_name;
 const waMsg = u.is_paid
   ? localText('مرحباً ساكن شقة ' + unitLabel + '، تم استلام اشتراك صيانة شهر ' + month + ' بسند رقم ' + (u.receipt_reference || '-') + '. شكراً لتعاونكم - إدارة البرج.', 'Dues received.')
   : localText('مرحباً ساكن شقة ' + unitLabel + '، نذكركم بسداد اشتراك صيانة شهر ' + month + ' بمبلغ ' + u.monthly_fee + ' ج.م. شاكرين حسن تعاونكم - إدارة البرج.', 'Dues reminder.');

 return `
   <div class="unit-card ${u.is_paid ? 'paid' : 'unpaid'}">
     <div class="unit-card-header">
       <div class="unit-card-title">
         <span class="unit-num-badge">🏢 ${localText('شقة', 'Unit')} ${escape(unitLabel)}</span>
         <span class="unit-floor-badge">${localText('طابق', 'Floor')} ${u.floor || 0}</span>
       </div>
       <div class="unit-card-pills">
         ${occBadgeHtml(occState, !allowAssign)}
         ${u.is_paid ? `<span class="badge ok">${localText('تم السداد', 'Paid')}</span>` : `<span class="badge warn">${localText('غير مسدد', 'Unpaid')}</span>`}
       </div>
     </div>
     <div class="unit-card-body">
       <div class="unit-owner-row">
         <div class="unit-owner-name">
           <span>👤 ${escape(resDisplay)}</span>
           ${allowAssign && !u.party_id ? `<button type="button" class="ghost micro btn-assign-owner" data-unit="${escape(u.unit_id)}" data-name="${escape(unitLabel)}" data-kind="owner" data-occ="${escape(occState)}">${localText('تعيين الساكن','Assign')}</button>` : ''}
         </div>
         ${u.resident_phone ? `<div class="unit-owner-phone"><a href="tel:${escape(u.resident_phone)}">📞 ${escape(u.resident_phone)}</a></div>` : ''}
       </div>
       <div class="unit-fee-row">
         <span class="unit-fee-label">${localText('اشتراك ' + monthDisplay + ':', 'Dues (' + monthDisplay + '):')}</span>
         <span class="unit-fee-amount">${money(u.monthly_fee)}</span>
       </div>
       ${u.is_paid ? `
         <div class="unit-paid-info">
           <span>🧾 ${localText('سند قبض:', 'Receipt:')} <strong>${escape(cleanRef(u.receipt_reference))}</strong></span>
           ${u.collected_at ? `<small class="muted">${escape(String(u.collected_at).slice(0, 10))}</small>` : ''}
         </div>
       ` : ''}
     </div>
     <div class="unit-card-actions">
       ${!u.is_paid ? `
         <button type="button" class="primary small btn-quick-collect" data-unit="${escape(u.unit_id)}" data-name="${escape(unitLabel)}" data-res="${escape(resDisplay)}" data-fee="${u.monthly_fee}" data-has-party="${u.party_id ? '1' : '0'}" data-occ="${escape(occState)}">
           ⚡ ${localText('تحصيل فوري', 'Quick Collect')}
         </button>
       ` : `
         <span class="paid-pill">✓ ${localText('مكتمل السداد', 'Paid')}</span>
       `}
       ${u.resident_phone ? `
         <a href="https://api.whatsapp.com/send?phone=${encodeURIComponent(waPhone)}&text=${encodeURIComponent(waMsg)}" target="_blank" rel="noopener noreferrer" class="button small whatsapp-btn">
           💬 ${localText('واتساب', 'WhatsApp')}
         </a>
       ` : ''}
     </div>
   </div>
 `;
}

function bindQuickCollectButtons(month, onSuccess){
 document.querySelectorAll('.btn-quick-collect').forEach(btn => {
   btn.onclick = () => {
     const uId = btn.dataset.unit;
     const uName = btn.dataset.name;
     const uRes = btn.dataset.res;
     const uFee = Number(btn.dataset.fee) > 0 ? btn.dataset.fee : '500';
     const hasParty = btn.dataset.hasParty !== '0';
     const occState = btn.dataset.occ || 'residing';

     const ownerFields = !hasParty ? `
       <div class="scope-note full" style="margin-bottom:10px">
         ℹ️ ${localText('لم يُعيَّن مالك أو ساكن لهذه الشقة بعد — أدخل اسمه هنا ليتم ربطه والتحصيل فوراً.', 'No owner/resident linked yet — enter name below to assign & collect.')}
       </div>
       ${field('name', '', { placeholder: localText('اسم المالك أو الساكن بالكامل', 'Owner / Resident Full Name') })}
       ${field('phone', '', { optional: true, placeholder: localText('رقم الهاتف (اختياري)', 'Phone number (optional)') })}
     ` : `<p class="muted full" style="margin-bottom:0.75rem">${localText('الساكن المسدد: ','Resident: ')}<strong>${escape(uRes)}</strong></p>`;

     modal(localText('تسجيل تحصيل فوري - شقة ' + uName, 'Quick Collection - Unit ' + uName),
       ownerFields +
       field('amount', uFee, { placeholder: localText('المبلغ المراد تحصيله (ج.م)', 'Amount to collect') }) +
       field('payment_channel', 'cash', {
         choices: [
           ['cash', localText('💵 نقدي / كاش', 'Cash')],
           ['instapay', localText('⚡ إنستاباي InstaPay', 'InstaPay')],
           ['wallet', localText('📱 محفظة إلكترونية (فودافون كاش / وي)', 'E-Wallet')],
           ['bank_transfer', localText('🏦 تحويل بنكي مباشر', 'Bank Transfer')]
         ]
       }) +
       field('reference', '', { optional: true, placeholder: localText('رقم المرجع / الإيصال (اختياري)', 'Reference / Receipt No (optional)') }),
       async (b) => {
         if (!b.amount || Number(b.amount) <= 0) {
           throw new Error(localText('يرجى إدخال مبلغ تحصيل صحيح أكبر من صفر', 'Amount must be positive'));
         }
         if (!hasParty) {
           if (!b.name || !b.name.trim()) {
             throw new Error(localText('يرجى إدخال اسم المالك أو الساكن أولاً', 'Please enter owner/resident name'));
           }
           await api('units/' + uId + '/assign-resident', {
             method: 'POST',
             body: JSON.stringify({
               name: b.name.trim(),
               phone: (b.phone || '').trim(),
               kind: 'owner',
               occupancy_state: occState
             })
           });
         }
         const res = await api('collections/quick-collect', {
           method: 'POST',
           body: JSON.stringify({
             unit_id: uId,
             amount: b.amount,
             payment_channel: b.payment_channel,
             method: b.payment_channel,
             reference: b.reference || '',
             month: month
           })
         });
         toast(localText('تم التحصيل بنجاح! سند قبض رقم: ' + res.receipt_reference, 'Collection successful! Receipt: ' + res.receipt_reference));
         cache = {};
         await onSuccess();
       }
     );
   };
 });
}

function bindCopyButtons(){
 document.querySelectorAll('[data-copy]').forEach(b=>{
   b.onclick=async()=>{
     try{
       await navigator.clipboard.writeText(b.dataset.copy);
       toast(localText('تم النسخ: ','Copied: ')+b.dataset.copy);
     }catch{
       toast(b.dataset.copy);
     }
   };
 });
}

async function dashboard(){
 const month = localStorage.tfCollectionMonth || new Date().toISOString().slice(0, 7);
 const parts = month.split('-');
 const mNum = parseInt(parts[1], 10) || 1;
 const monthNamesAr = ['', 'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
 const monthNamesEn = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
 const monthDisplay = (lang === 'ar' ? monthNamesAr[mNum] : monthNamesEn[mNum]) + ' ' + parts[0];

 if (role() === 'resident') {
   const [invoicesList, ticketsList, proofsList, announcementsList, propsList] = await Promise.all([
     rows('invoices').catch(() => []),
     rows('tickets').catch(() => []),
     rows('payment_proofs').catch(() => []),
     rows('announcements').catch(() => []),
     rows('properties').catch(() => [])
   ]);
   const prop = propsList[0] || {};
   const unpaidInvoices = invoicesList.filter(i => i.status === 'issued');
   const totalDue = unpaidInvoices.reduce((a, i) => a + Number(i.amount || 0), 0);
   const openTickets = ticketsList.filter(x => !['closed', 'resolved'].includes(x.status));
   const orgName = me.organizations.find(o => o.id === org)?.name || localText('البرج', 'Tower');

   $('#content').innerHTML = head(
     localText('بوابة الساكن', 'Resident Portal'),
     `<button class="primary" data-quick="submit_proof">${icon('plus',17)}${t('quick_proof')}</button>
      <button data-quick="new_ticket">${icon('tool',17)}${localText('طلب صيانة','Request Maintenance')}</button>`
   ) + `
     <div class="card hero compact-hero">
       <div class="hero-copy">
         <div class="eyebrow">${localText('بوابة الملاك والسكان','RESIDENT & OWNER PORTAL')}</div>
         <h2>${localText('أهلاً بك في ','Welcome to ')}${escape(orgName)}</h2>
         <p>${localText('تابع مستحقاتك، أرسل إثبات السداد، وتواصل مع إدارة البرج بسهولة.','Track your dues, upload payment slips, and submit maintenance requests.')}</p>
       </div>
       <span class="hero-tag">${monthDisplay}</span>
     </div>

     ${(prop.instapay_id || prop.wallet_number) ? `
       <div class="tower-payment-banner">
         <div>
           <div class="tower-payment-title">⚡ ${localText('بيانات الدفع الإلكتروني للبرج:','Tower Electronic Payment Details:')}</div>
           <div class="tower-payment-channels">
             ${prop.instapay_id ? `<div class="tower-channel-item"><span class="tower-channel-label">${localText('إنستاباي (InstaPay IPA):','InstaPay IPA:')}</span><div class="channel-copy-row"><span class="tower-channel-val">${escape(prop.instapay_id)}</span><button type="button" class="ghost micro" data-copy="${escape(prop.instapay_id)}">${localText('نسخ','Copy')}</button></div></div>` : ''}
             ${prop.wallet_number ? `<div class="tower-channel-item"><span class="tower-channel-label">${localText('محفظة إلكترونية:','E-Wallet:')}</span><div class="channel-copy-row"><span class="tower-channel-val">${escape(prop.wallet_number)}</span><button type="button" class="ghost micro" data-copy="${escape(prop.wallet_number)}">${localText('نسخ','Copy')}</button></div></div>` : ''}
           </div>
         </div>
         <button class="primary small" data-quick="submit_proof">${localText('إرسال إثبات تحويل','Submit Payment Proof')}</button>
       </div>
     ` : ''}

     <div class="kpi-grid" style="margin-top:1.25rem">
       <article class="kpi">
         <div class="kpi-top"><h3>${localText('المستحق للدفع حالياً','Outstanding Dues')}</h3><span class="kpi-top-icon" style="background:var(--danger-bg);color:var(--danger)">💳</span></div>
         <b style="color:${totalDue>0?'var(--danger)':'var(--success)'}">${money(totalDue)}</b>
         <div class="kpi-foot">${unpaidInvoices.length} ${localText('مطالبة غير مسددة','unpaid invoices')}</div>
       </article>
       <article class="kpi">
         <div class="kpi-top"><h3>${localText('إثباتات قيد المراجعة','Pending Slips')}</h3><span class="kpi-top-icon">📱</span></div>
         <b>${proofsList.filter(p => p.status === 'pending').length}</b>
         <div class="kpi-foot">${localText('إجمالي المرسل: ','Total sent: ')}${proofsList.length}</div>
       </article>
       <article class="kpi">
         <div class="kpi-top"><h3>${localText('طلبات الصيانة المفتوحة','Open Tickets')}</h3><span class="kpi-top-icon">🛠️</span></div>
         <b>${openTickets.length}</b>
         <div class="kpi-foot">${localText('متابعة الصيانة والمرافق','Maintenance tracking')}</div>
       </article>
       <article class="kpi">
         <div class="kpi-top"><h3>${localText('إعلانات البرج','Announcements')}</h3><span class="kpi-top-icon">📢</span></div>
         <b>${announcementsList.length}</b>
         <div class="kpi-foot">${localText('تنبيهات اتحاد الشاغلين','Building updates')}</div>
       </article>
     </div>

     <div class="grid">
       <article class="card">
         <div class="card-header"><h2>${localText('أحدث الفواتير والمستحقات','Recent Invoices')}</h2><button class="text-button" data-go="invoices">${localText('عرض الكل','View all')}</button></div>
         ${invoicesList.length ? invoicesList.slice(0, 5).map(inv => `
           <div class="listrow">
             <div><b>${escape(inv.number || inv.description || t('invoices'))}</b><p class="muted">${escape(inv.due_date || '')}</p></div>
             <div style="display:flex;align-items:center;gap:8px"><strong>${money(inv.amount)}</strong><span class="badge ${inv.status==='issued'?'warn':'ok'}">${t(inv.status)}</span></div>
           </div>
         `).join('') : `<div class="empty"><strong>${localText('لا توجد فواتير مسجلة','No invoices yet')}</strong></div>`}
       </article>
       <article class="card">
         <div class="card-header"><h2>${localText('إعلانات وتعميمات البرج','Building Announcements')}</h2><button class="text-button" data-go="announcements">${localText('عرض الكل','View all')}</button></div>
         ${announcementsList.length ? announcementsList.slice(0, 4).map(a => `
           <div class="listrow"><div><b>${escape(a.title)}</b><p class="muted">${escape(a.body || '')}</p></div></div>
         `).join('') : `<div class="empty"><strong>${localText('لا توجد إعلانات جديدة','No announcements yet')}</strong></div>`}
       </article>
     </div>
   `;
   bindCopyButtons();
   return;
 }

 const [colData, expList, recList, ticketsList, proofsList, propsList, summary] = await Promise.all([
   api('collections/monthly?month=' + month).catch(() => ({ summary: {}, units: [], property_settings: {} })),
   rows('expenses').catch(() => []),
   rows('receipts').catch(() => []),
   rows('tickets').catch(() => []),
   rows('payment_proofs').catch(() => []),
   rows('properties').catch(() => []),
   api('dashboard').catch(() => ({ units: { total: 0, occupied: 0, vacant: 0, maintenance: 0 } }))
 ]);

 const s = colData.summary || {};
 const units = colData.units || [];
 const prop = colData.property_settings || {};

 const totalIn = recList.reduce((acc, r) => acc + Number(r.amount || 0), 0);
 const totalOut = expList.filter(e => e.status === 'approved' || !e.status).reduce((acc, e) => acc + Number(e.amount || 0), 0);
 const sandokBalance = totalIn - totalOut;

 const totalArrears = s.total_remaining !== undefined ? s.total_remaining : 0;
 const monthCollected = s.total_collected !== undefined ? s.total_collected : 0;
 const monthRate = s.collection_rate || 0;

 const openTickets = ticketsList.filter(x => !['closed', 'resolved'].includes(x.status));
 const pendingProofs = proofsList.filter(p => p.status === 'pending');

 const quickActionsHtml = `
   <button class="primary" data-go="collections">${icon('wallet',17)}${localText('جدول التحصيل الشهري','Monthly Collections')}</button>
   <button data-quick="expense">${icon('plus',17)}${localText('تسجيل مصروف','Add Expense')}</button>
 `;

 const needsSetup = !propsList.length || !units.length;
 const orgName = me.organizations.find(o=>o.id===org)?.name || localText('البرج','Tower');

 $('#content').innerHTML = head(localText('خزينة وصندوق العمارة', 'Building Sandok & Dashboard'), quickActionsHtml) + `
   <div class="card hero compact-hero">
     <div class="hero-copy">
       <div class="eyebrow">${localText('منظومة إدارة الأبراج · اتحاد الشاغلين','TOWER & SANDOK SYSTEM')}</div>
       <h2>${localText('صندوق وخزينة ','Treasury: ')}${escape(orgName)}</h2>
       <p>${localText('رصيد الخزينة، التحصيل الشهري عبر إنستاباي والمحافظ، ومتابعة الصيانة.','Treasury balance, monthly collections, and building maintenance.')}</p>
     </div>
     <span class="hero-tag">${monthDisplay}</span>
   </div>

   ${needsSetup ? `
     <div class="card setup-guide">
       <div class="setup-guide-head">
         <div>
           <strong>🚀 ${localText('ابدأ تجهيز برجك في 3 خطوات بسيطة','Set up your tower in 3 quick steps')}</strong>
           <p class="muted">${localText('أكمل الخطوات التالية لتظهر الشقق ويبدأ التحصيل فوراً.','Complete these steps to start collecting monthly dues.')}</p>
         </div>
       </div>
       <div class="setup-steps">
         <button type="button" class="setup-step ${propsList.length?'done':''}" data-go="properties">
           <span class="step-num">${propsList.length?'✓':'1'}</span>
           <span><strong>${localText('إضافة البرج وبيانات الدفع','Add Tower & Payment Info')}</strong><small>${localText('الاسم، معرف إنستاباي، والمحفظة','Name, InstaPay & Wallet')}</small></span>
         </button>
         <button type="button" class="setup-step ${units.length?'done':''}" data-quick="${propsList.length?'units_batch':''}" ${!propsList.length?'data-go="properties"':''}>
           <span class="step-num">${units.length?'✓':'2'}</span>
           <span><strong>${localText('توليد الأدوار والشقق دفعة واحدة','Generate Floors & Units')}</strong><small>${localText('أضف كل الشقق في ثوانٍ','Batch create apartments')}</small></span>
         </button>
         <button type="button" class="setup-step" data-go="collections">
           <span class="step-num">3</span>
           <span><strong>${localText('بدء التحصيل الشهري','Start Monthly Collections')}</strong><small>${localText('توليد مطالبات الشهر ومتابعة السداد','Generate dues & collect')}</small></span>
         </button>
       </div>
     </div>
   ` : ''}

   ${pendingProofs.length ? `
     <div class="notice action-notice">
       <span>📱 ${localText('يوجد ','There are ')}<strong>${pendingProofs.length}</strong> ${localText('إثبات تحويل مالي بانتظار المراجعة والاعتماد.','payment proof(s) awaiting review.')}</span>
       <button class="primary small" data-go="payment_proofs">${localText('مراجعة الآن','Review Now')}</button>
     </div>
   ` : ''}

   <div class="tower-payment-banner">
     <div>
       <div class="tower-payment-title">⚡ ${localText('قنوات التحصيل الإلكتروني للبرج:','Tower Electronic Payment Channels:')}</div>
       <div class="tower-payment-channels">
         <div class="tower-channel-item">
           <span class="tower-channel-label">${localText('إنستاباي (InstaPay IPA):','InstaPay IPA:')}</span>
           <div class="channel-copy-row">
             <span class="tower-channel-val">${prop.instapay_id ? escape(prop.instapay_id) : `<span class="muted">${localText('غير محدد','Not set')}</span>`}</span>
             ${prop.instapay_id ? `<button type="button" class="ghost micro" data-copy="${escape(prop.instapay_id)}">${localText('نسخ','Copy')}</button>` : ''}
           </div>
         </div>
         <div class="tower-channel-item">
           <span class="tower-channel-label">${localText('المحفظة الإلكترونية:','E-Wallet Mobile:')}</span>
           <div class="channel-copy-row">
             <span class="tower-channel-val">${prop.wallet_number ? escape(prop.wallet_number) : `<span class="muted">${localText('غير محدد','Not set')}</span>`}</span>
             ${prop.wallet_number ? `<button type="button" class="ghost micro" data-copy="${escape(prop.wallet_number)}">${localText('نسخ','Copy')}</button>` : ''}
           </div>
         </div>
       </div>
     </div>
     <button class="ghost small" data-go="properties">${localText('⚙️ تعديل بيانات البرج','Edit Tower Info')}</button>
   </div>

   <div class="kpi-grid" style="margin-top:1.25rem">
     <article class="kpi">
       <div class="kpi-top">
         <h3>${localText('رصيد الخزينة الفعلي','Treasury Balance')}</h3>
         <span class="kpi-top-icon">${icon('wallet',17)}</span>
       </div>
       <b style="color:var(--primary)" title="${money(sandokBalance)}">${money(sandokBalance)}</b>
       <div class="kpi-foot"><span class="dot"></span> ${localText('صافي الرصيد بعد خصم المصروفات','Net balance after expenses')}</div>
     </article>

     <article class="kpi">
       <div class="kpi-top">
         <h3>${localText('المتأخرات على الشقق','Total Arrears')}</h3>
         <span class="kpi-top-icon" style="background:var(--danger-bg);color:var(--danger)">${icon('clock',17)}</span>
       </div>
       <b style="color:var(--danger)" title="${money(totalArrears)}">${money(totalArrears)}</b>
       <div class="kpi-foot"><span class="dot" style="background:var(--danger)"></span> ${localText('مستحقات معلقة غير مسددة','Pending uncollected dues')}</div>
     </article>

     <article class="kpi">
       <div class="kpi-top">
         <h3>${localText('تحصيل ' + monthDisplay,'Collected (' + monthDisplay + ')')}</h3>
         <span class="kpi-top-icon" style="background:var(--success-bg);color:var(--success)">${icon('chart',17)}</span>
       </div>
       <b style="color:var(--success)" title="${money(monthCollected)}">${money(monthCollected)}</b>
       <div class="kpi-foot"><span class="dot" style="background:var(--success)"></span> ${localText('نسبة التحصيل: ','Collection rate: ')}<strong>${monthRate}%</strong></div>
     </article>

     <article class="kpi">
       <div class="kpi-top">
         <h3>${localText('الشقق والوحدات','Units & Condos')}</h3>
         <span class="kpi-top-icon">${icon('building',17)}</span>
       </div>
       <b title="${summary.units.total||units.length}">${summary.units.total||units.length}</b>
       <div class="kpi-foot"><span class="dot"></span> ${localText('كل الوحدات مسجلة تمليك','Registered as owned')}</div>
     </article>
   </div>

   <div class="grid">
     <article class="card">
       <div class="card-header">
         <h2>${localText('حالات إشغال الوحدات','Unit Occupancy States')}</h2>
         <button class="text-button" data-go="units">${localText('إدارة الوحدات','Manage units')}</button>
       </div>
       <div class="occupancy-widget">
         <div class="occupancy-summary-row">
           <div class="occupancy-pill residing">
             <span class="occupancy-pill-icon">🟢</span>
             <div class="occupancy-pill-info">
               <span class="occupancy-pill-label">${localText('مشغولة ومقيمة','Residing')}</span>
               <strong class="occupancy-pill-count">${units.filter(u=>normOcc(u.occupancy_state)==='residing').length}</strong>
             </div>
           </div>
           <div class="occupancy-pill closed">
             <span class="occupancy-pill-icon">🟡</span>
             <div class="occupancy-pill-info">
               <span class="occupancy-pill-label">${localText('مغلقة','Closed')}</span>
               <strong class="occupancy-pill-count">${units.filter(u=>normOcc(u.occupancy_state)==='closed').length}</strong>
             </div>
           </div>
           <div class="occupancy-pill finishing">
             <span class="occupancy-pill-icon">🔵</span>
             <div class="occupancy-pill-info">
               <span class="occupancy-pill-label">${localText('تحت التشطيب','Finishing')}</span>
               <strong class="occupancy-pill-count">${units.filter(u=>normOcc(u.occupancy_state)==='finishing').length}</strong>
             </div>
           </div>
         </div>
         <div class="scope-note">
           <span>ℹ️</span>
           <span>${localText('جميع الوحدات مسجلة بنظام التمليك واتحاد الشاغلين.','Condo & HOA management scope — all units are owned.')}</span>
         </div>
       </div>
     </article>

     <article class="card">
       <div class="card-header">
         <h2>${localText('طلبات الصيانة المفتوحة','Open Maintenance')}</h2>
         <div class="actions">
           <button class="ghost micro" data-quick="new_ticket">${localText('＋ بلاغ','+ Ticket')}</button>
           <button class="text-button" data-go="tickets">${localText('عرض الكل','View all')}</button>
         </div>
       </div>
       ${openTickets.length ? openTickets.slice(-4).reverse().map(x => `
         <div class="listrow">
           <div class="listrow-main"><span class="list-icon">${icon('tool',17)}</span><div><b>${escape(x.title)}</b><p class="muted">${t(x.priority)}</p></div></div>
           <span class="badge ${x.priority==='urgent'?'warn':''}">${t(x.status)}</span>
         </div>
       `).join('') : `<div class="empty compact-empty"><span class="empty-icon">${icon('check',22)}</span><strong>${localText('لا توجد بلاغات صيانة مفتوحة','Everything is fine')}</strong><p>${localText('مرافق البرج تعمل بشكل سليم.','All tower facilities are running smoothly.')}</p></div>`}
     </article>
   </div>

   <div class="dashboard-full">
     <article class="card">
        <div class="card-header">
          <h2>${localText('تحصيل شقق البرج لشهر ' + monthDisplay, 'Monthly Unit Collections (' + monthDisplay + ')')}</h2>
          <button class="primary small" data-go="collections">${localText('جدول التحصيل الكامل','Full Collections')}</button>
        </div>
        ${units.length ? `
          <div class="units-grid" style="margin-top:0.75rem">
            ${units.slice(0, 6).map(u => renderUnitCollectionCard(u, month, monthDisplay, false)).join('')}
          </div>
        ` : `<div class="empty compact-empty"><p>${localText('لم يتم تسجيل شقق في هذا البرج بعد.','No units registered yet.')}</p><div class="actions"><button class="primary" data-quick="${propsList.length?'units_batch':''}" ${!propsList.length?'data-go="properties"':''}>${localText('⚡ توليد الأدوار والشقق','Batch Generate Units')}</button><button class="ghost" data-go="units">${localText('فتح صفحة الشقق','Open Units')}</button></div></div>`}
      </article>
   </div>
 `;

 bindCopyButtons();
 bindQuickCollectButtons(month, render);
}

const columns={
 properties:['name','kind','address','instapay_id','wallet_number'],
 units:['unit_number','name','property_id','floor','occupancy_state','resident_phone'],
 parties:['name','kind','phone','email'],
 leases:['unit_id','party_id','start_date','end_date','rent','status'],
 ownerships:['unit_id','party_id','share'],
 invoices:['number','party_id','description','amount','due_date','status'],
 receipts:['reference','amount','received_on'],
 expenses:['description','amount','status'],
 money_accounts:['name','property_id','kind','balance'],
 payment_proofs:['reference','unit_id','amount','payment_method','status','created_at'],
 fines:['title','unit_id','amount','status','destination'],
 credit_balances:['party_id','property_id','balance'],
 vendor_contracts:['title','property_id','vendor_id','amount','frequency','status'],
 budgets:['name','property_id','period','start_date','end_date','status'],
 support_tickets:['ticket_number','title','category','priority','status','created_at'],
 journals:['description','entry_date','status'],
 accounts:['code','name','kind'],
 tickets:['title','priority','status','technician_id'],
 assets:['name','property_id','serial','next_service'],
 technicians:['name','specialty','phone'],
 announcements:['title','body','created_at'],
 notifications:['message','created_at'],
 audit_logs:['entity','action','entity_id','created_at']
};

function canWrite(entity){
 const r=role();
 if(r==='admin')return true;
 if(r==='viewer')return false;
 if(r==='resident')return ['tickets','payment_proofs','support_tickets'].includes(entity);
 if(['invoices','expenses','accounts','journals','money_accounts','fines','credit_balances'].includes(entity))return ['manager','accountant'].includes(r);
 if(['assets','tickets','technicians','vendor_contracts','budgets'].includes(entity))return ['manager','technician'].includes(r);
 return r==='manager';
}

function openAssignOwnerModal(uId, uName, currentOcc, onSuccess){
 modal(localText('تعيين المالك / الساكن - شقة ' + uName, 'Assign Resident / Owner - Unit ' + uName),
   field('name', '', { placeholder: localText('اسم المالك أو الساكن بالكامل', 'Full Name') }) +
   field('phone', '', { optional: true, placeholder: localText('رقم الهاتف للتواصل والواتساب', 'Phone number') }) +
   field('occupancy_state', currentOcc || 'residing', {
     choices: [
       ['residing', localText('مشغولة ومقيمة 🟢', 'Residing 🟢')],
       ['closed', localText('مغلقة 🟡', 'Closed 🟡')],
       ['finishing', localText('تحت التشطيب 🔵', 'Finishing 🔵')]
     ]
   }),
   async (b) => {
     if (!b.name || !b.name.trim()) return uiAlert(localText('بيانات ناقصة', 'Missing Data'), localText('يرجى إدخال اسم المالك أو الساكن بالكامل', 'Please enter a name'), 'danger');
     await api('units/' + uId + '/assign-resident', {
       method: 'POST',
       body: JSON.stringify({
         name: b.name.trim(),
         phone: (b.phone || '').trim(),
         kind: 'owner',
         occupancy_state: b.occupancy_state || 'residing'
       })
     });
     toast(localText('تم حفظ وتعيين المالك وحالة الشقة بنجاح', 'Assigned successfully'));
     cache = {};
     await onSuccess();
   }
 );
}

function rowActionsMarkup(entity, x){
 const btns = [];
 if (schemas[entity] && !['invoices','expenses','payment_proofs'].includes(entity) && canWrite(entity) && role() !== 'resident') {
   btns.push(`<button type="button" data-edit="${x.id}">${t('edit')}</button>`);
 }
 if (entity === 'units' && ['admin','manager'].includes(role())) {
   btns.push(`<button type="button" class="ghost" data-assign-unit="${x.id}" data-unit-name="${escape(x.unit_number || x.name)}" data-unit-occ="${escape(x.occupancy_state || 'residing')}">${localText('👤 تعيين الساكن','Assign Resident')}</button>`);
 }
 if (entity === 'properties' && ['admin','manager'].includes(role())) {
   btns.push(`<button type="button" data-del-prop="${x.id}" class="danger">${localText('🗑️ حذف البرج','Delete Tower')}</button>`);
 }
 if (entity === 'invoices' && canWrite(entity)) {
   if (x.status === 'draft') btns.push(`<button type="button" class="primary" data-issue="${x.id}">${t('issue')}</button>`);
   else if (x.status === 'issued') btns.push(`<button type="button" class="primary" data-collect="${x.id}">${t('collect')}</button>`);
 }
 if (entity === 'expenses' && x.status === 'pending' && ['admin','manager'].includes(role())) {
   btns.push(`<button type="button" class="primary" data-approve="${x.id}">${t('approve')}</button><button type="button" data-reject="${x.id}" class="danger">${t('reject')}</button>`);
 }
 if (entity === 'payment_proofs' && x.status === 'pending' && ['admin','manager'].includes(role())) {
   btns.push(`<button type="button" class="primary" data-approve-proof="${x.id}">${t('approve')}</button><button type="button" data-reject-proof="${x.id}" class="danger">${t('reject')}</button>`);
 }
 if (entity === 'fines' && x.status === 'pending' && ['admin','manager'].includes(role())) {
   btns.push(`<button type="button" data-exempt-fine="${x.id}">${t('exempt_btn')}</button>`);
 }
 if (entity === 'tickets' && ['admin','manager','technician'].includes(role())) {
   if (x.status === 'open' || x.status === 'assigned') btns.push(`<button type="button" data-ticket-move="${x.id}" data-to="in_progress" class="ghost ticket-step-btn">▶️ ${localText('بدء العمل','Start')}</button>`);
   else if (x.status === 'in_progress') btns.push(`<button type="button" data-ticket-move="${x.id}" data-to="resolved" class="ghost ticket-step-btn ok">✅ ${localText('تم الحل','Resolve')}</button>`);
   else if (x.status === 'resolved' && ['admin','manager'].includes(role())) btns.push(`<button type="button" data-ticket-move="${x.id}" data-to="closed" class="ghost ticket-step-btn">🔒 ${localText('إغلاق','Close')}</button>`);
 }
 if (entity === 'notifications') {
   if (!x.read_at) btns.push(`<button type="button" class="primary" data-read-notif="${x.id}">✓ ${localText('تحديد كمقروء','Mark read')}</button>`);
   else btns.push(`<span class="badge">${localText('مقروء','Read')}</span>`);
 }
 return btns.join('');
}

function formatCellValue(k, v, row={}){
 if (['status','priority'].includes(k)) {
   return `<span class="badge ${['pending','urgent','draft','open','high','critical'].includes(v)?'warn':''}">${escape(t(v))}</span>`;
 }
 if (k === 'message' && !row.read_at && page === 'notifications') {
   return `<span class="badge warn notif-new-badge">${localText('جديد','New')}</span>` + escape(display(k, v));
 }
 if (k === 'occupancy_state') return occBadgeHtml(v, true);
 if (k === 'unit_number' && !v && row.name) return escape(row.name);
 if (['amount','rent','balance'].includes(k)) return `<strong class="money-val">${money(v)}</strong>`;
 if (v === null || v === undefined || String(v).trim() === '') return `<span class="muted">—</span>`;
 return escape(display(k, v));
}

async function listing(entity){
 const data=await rows(entity);
 const cols=columns[entity]||[];
 const deps=[...new Set(cols.filter(k=>relations[k]).map(k=>relations[k]))];
 await Promise.all(deps.map(rows));

 const batchBtn = (entity==='units' && canWrite('units')) ? `<button type="button" data-quick="units_batch">⚡ ${localText('توليد أدوار وشقق','Batch Units')}</button>` : '';
 const readAllBtn = (entity==='notifications' && data.some(x=>!x.read_at)) ? `<button type="button" id="read-all-notifs">✓ ${localText('تحديد الكل كمقروء','Mark all read')}</button>` : '';
 $('#content').innerHTML=head(
   t(entity),
   `${readAllBtn}<button id="export">${t('export')}</button>${batchBtn}${(schemas[entity]||entity==='journals')&&canWrite(entity)?`<button class="primary" id="add">＋ ${t('add')}</button>`:''}`
 )+`
   <div class="table-toolbar">
     <div class="search-wrap">${icon('search',18)}<input id="search" class="search" aria-label="${t('search')}" placeholder="${t('search')}"></div>
     <span class="table-count">${data.length} ${localText('سجل','records')}</span>
   </div>
   <div id="records"></div>
 `;

 const draw=(list)=>{
   $('#records').innerHTML=list.length?`
     <div class="tablewrap desktop-table">
       <table>
         <thead><tr>${cols.map(k=>`<th>${t(k)}</th>`).join('')}<th></th></tr></thead>
         <tbody>
           ${list.map(x=>`
             <tr>
               ${cols.map(k=>`<td>${formatCellValue(k,x[k],x)}</td>`).join('')}
               <td><div class="actions">${rowActionsMarkup(entity, x)}</div></td>
             </tr>
           `).join('')}
         </tbody>
       </table>
     </div>
     <div class="mobile-records-list">
       ${list.map(x=>{
         const acts = rowActionsMarkup(entity, x);
         return `
           <article class="card mobile-record-card">
             <div class="mobile-record-fields">
               ${cols.map((k, idx)=>`
                 <div class="mobile-record-row ${idx===0?'is-primary':''}">
                   <span class="mobile-record-label">${t(k)}</span>
                   <span class="mobile-record-val">${formatCellValue(k,x[k],x)}</span>
                 </div>
               `).join('')}
             </div>
             ${acts ? `<div class="mobile-record-actions">${acts}</div>` : ''}
           </article>
         `;
       }).join('')}
     </div>
   `:`<div class="card">${emptyState(entity,!!schemas[entity]&&canWrite(entity))}</div>`;

   document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editor(entity,data.find(x=>x.id===b.dataset.edit)));
   document.querySelectorAll('[data-assign-unit]').forEach(b=>b.onclick=()=>openAssignOwnerModal(b.dataset.assignUnit,b.dataset.unitName,b.dataset.unitOcc,render));
   document.querySelectorAll('[data-ticket-move]').forEach(b=>b.onclick=()=>perform(()=>api(`tickets/${b.dataset.ticketMove}`,{method:'PATCH',body:JSON.stringify({status:b.dataset.to})})));
   document.querySelectorAll('[data-del-prop]').forEach(b=>b.onclick=async()=>{
      const ok = await uiConfirm(
        localText('حذف البرج السكني', 'Delete Tower'),
        localText('تحذير هام: هل أنت متأكد من حذف هذا البرج نهائياً بما يشمل كافة وحداته وسجلاته المالية؟ هذا الإجراء لا يمكن التراجع عنه.', 'Warning: Are you sure you want to permanently delete this tower and all its units and records?'),
        { danger: true, confirmText: localText('نعم، حذف البرج نهائياً', 'Yes, Delete Tower') }
      );
      if(!ok) return;
      try{
        await api('properties/'+b.dataset.delProp+'?force=true',{method:'DELETE'});
        toast(localText('تم حذف البرج بنجاح','Tower deleted successfully'));
        cache={};await render();
      }catch(err){
        uiAlert(localText('تعذر حذف البرج', 'Delete Error'), err.message, 'danger');
      }
    });
   document.querySelectorAll('[data-issue]').forEach(b=>b.onclick=()=>perform(()=>api(`invoices/${b.dataset.issue}/issue`,{method:'POST',body:'{}'})));
   document.querySelectorAll('[data-collect]').forEach(b=>b.onclick=()=>collection(b.dataset.collect));
   for(const [attr,decision] of [['approve','approved'],['reject','rejected']]) {
     document.querySelectorAll(`[data-${attr}]`).forEach(b=>b.onclick=()=>perform(()=>api(`expenses/${b.dataset[attr]}/decide`,{method:'POST',body:JSON.stringify({decision})})));
   }
   document.querySelectorAll('[data-approve-proof]').forEach(b=>b.onclick=()=>perform(()=>api(`payment_proofs/${b.dataset.approveProof}/review`,{method:'POST',body:JSON.stringify({decision:'approved'})})));
   document.querySelectorAll('[data-reject-proof]').forEach(b=>b.onclick=()=>modal(t('reject'),field('reason','',{optional:false}),res=>api(`payment_proofs/${b.dataset.rejectProof}/review`,{method:'POST',body:JSON.stringify({decision:'rejected',rejection_reason:res.reason})})));
   document.querySelectorAll('[data-exempt-fine]').forEach(b=>b.onclick=()=>modal(t('exempt_btn'),field('reason','',{optional:false}),res=>api(`fines/${b.dataset.exemptFine}/exempt`,{method:'POST',body:JSON.stringify({reason:res.reason})})));
   document.querySelectorAll('[data-read-notif]').forEach(b=>b.onclick=()=>perform(()=>api(`notifications/${b.dataset.readNotif}/read`,{method:'POST',body:'{}'})));
 };

 draw(data);
 if ($('#read-all-notifs')) {
   $('#read-all-notifs').onclick = () => perform(() => Promise.all(data.filter(x => !x.read_at).map(x => api(`notifications/${x.id}/read`, { method: 'POST', body: '{}' }))));
 }
 $('#search').oninput=e=>{const q=e.target.value.toLowerCase();draw(data.filter(x=>cols.some(k=>String(display(k,x[k])).toLowerCase().includes(q))));};
 $('#export').onclick=()=>csv(entity,cols,data);
 if($('#add'))$('#add').onclick=()=>entity==='journals'?journalForm():editor(entity);
}

function csv(name,cols,data){
 const cell=v=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"';
 const text='\ufeff'+[cols.map(t),...data.map(x=>cols.map(k=>display(k,x[k])))].map(r=>r.map(cell).join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='towerflow-'+name+'.csv';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),500);
}

function uiConfirm(title, message, options = {}) {
  return new Promise((resolve) => {
    const d = $('#modal');
    const isDanger = options.danger ?? true;
    const confirmLabel = options.confirmText || (isDanger ? localText('تأكيد الحذف', 'Delete') : localText('تأكيد', 'Confirm'));
    const cancelLabel = options.cancelText || localText('إلغاء', 'Cancel');
    const iconGlyph = options.icon || (isDanger ? '🗑️' : '⚠️');

    d.setAttribute('aria-label', title);
    d.innerHTML = `
      <div class="dialog-content">
        <div class="dialog-header">
          <span class="dialog-icon">${iconGlyph}</span>
          <h3>${escape(title)}</h3>
        </div>
        <div class="dialog-body">
          <p>${escape(message)}</p>
        </div>
        <div class="dialog-actions">
          <button type="button" class="ghost" id="dlg-cancel">${cancelLabel}</button>
          <button type="button" class="${isDanger ? 'danger' : 'primary'}" id="dlg-confirm">${confirmLabel}</button>
        </div>
      </div>
    `;

    const cancelBtn = $('#dlg-cancel');
    const confirmBtn = $('#dlg-confirm');

    cancelBtn.onclick = () => {
      d.close();
      resolve(false);
    };

    confirmBtn.onclick = () => {
      d.close();
      resolve(true);
    };

    d.oncancel = (e) => {
      e.preventDefault();
      d.close();
      resolve(false);
    };

    d.showModal();
    confirmBtn.focus();
  });
}

function uiAlert(title, message, type = 'info') {
  return new Promise((resolve) => {
    const d = $('#modal');
    const iconGlyph = type === 'danger' ? '⚠️' : type === 'success' ? '✅' : 'ℹ️';
    const okLabel = localText('حسناً', 'OK');

    d.setAttribute('aria-label', title);
    d.innerHTML = `
      <div class="dialog-content">
        <div class="dialog-header">
          <span class="dialog-icon">${iconGlyph}</span>
          <h3>${escape(title)}</h3>
        </div>
        <div class="dialog-body">
          <p>${escape(message)}</p>
        </div>
        <div class="dialog-actions">
          <button type="button" class="primary" id="dlg-ok">${okLabel}</button>
        </div>
      </div>
    `;

    const okBtn = $('#dlg-ok');
    okBtn.onclick = () => {
      d.close();
      resolve();
    };

    d.oncancel = (e) => {
      e.preventDefault();
      d.close();
      resolve();
    };

    d.showModal();
    okBtn.focus();
  });
}

function uiPrompt(title, message, defaultValue = '', options = {}) {
  return new Promise((resolve) => {
    const d = $('#modal');
    const inputType = options.inputType || 'text';
    const confirmLabel = options.confirmText || localText('متابعة', 'Continue');
    const cancelLabel = options.cancelText || localText('إلغاء', 'Cancel');
    const iconGlyph = options.icon || '⚡';

    d.setAttribute('aria-label', title);
    d.innerHTML = `
      <form id="dlg-prompt-form" class="dialog-content">
        <div class="dialog-header">
          <span class="dialog-icon">${iconGlyph}</span>
          <h3>${escape(title)}</h3>
        </div>
        <div class="dialog-body">
          <p>${escape(message)}</p>
          <div class="dialog-input-wrap">
            <label class="sr-only" for="dlg-prompt-input">${escape(title)}</label><input id="dlg-prompt-input" type="${inputType}" value="${escape(defaultValue)}" required autofocus>
          </div>
        </div>
        <div class="dialog-actions">
          <button type="button" class="ghost" id="dlg-prompt-cancel">${cancelLabel}</button>
          <button type="submit" class="primary">${confirmLabel}</button>
        </div>
      </form>
    `;

    const cancelBtn = $('#dlg-prompt-cancel');
    const form = $('#dlg-prompt-form');
    const input = $('#dlg-prompt-input');

    cancelBtn.onclick = () => {
      d.close();
      resolve(null);
    };

    form.onsubmit = (e) => {
      e.preventDefault();
      const val = input.value;
      d.close();
      resolve(val);
    };

    d.oncancel = (e) => {
      e.preventDefault();
      d.close();
      resolve(null);
    };

    d.showModal();
    input.focus();
    input.select();
  });
}

// Global window fallbacks for safety
window.alert = (msg) => uiAlert(localText('تنبيه', 'Notice'), String(msg));
window.confirm = (msg) => uiConfirm(localText('تأكيد الإجراء', 'Confirm Action'), String(msg));
window.prompt = (msg, dflt) => uiPrompt(localText('إدخال مطلوب', 'Input Required'), String(msg), dflt || '');

function modal(title,fields,submit){
 const d=$('#modal');
 d.setAttribute('aria-label',title);d.innerHTML=`<form id="editor"><h2>${escape(title)}</h2><div class="fields">${fields}</div><div class="error" id="formerror" role="alert"></div><div class="actions"><button type="button" id="cancel">${t('cancel')}</button><button class="primary" type="submit">${t('save')}</button></div></form>`;
 $('#cancel').onclick=()=>d.close();
 $('#editor').onsubmit=async e=>{
   e.preventDefault();e.submitter.disabled=true;
   try{await submit(Object.fromEntries(new FormData(e.target)));d.close();toast(t('saved'));cache={};await render();}catch(error){
     let msg = error.message;
     if (msg && msg.includes('Invalid ticket status transition')) {
       msg = localText(
         'مسار حالة التذكرة غير متاح مباشرة. التسلسل النظامي: مفتوح ⬅️ جارٍ العمل ⬅️ تم الحل ⬅️ إغلاق نهائي.',
         'Invalid ticket transition. Allowed order: Open -> In Progress -> Resolved -> Closed.'
       );
     }
     $('#formerror').textContent = msg;
   }finally{e.submitter.disabled=false;}
 };
 d.showModal();
}

function field(key,value='',options={}){
 const label=t(key),choices=options.choices,ph=options.placeholder?` placeholder="${escape(options.placeholder)}"`:'';
 const type=key.endsWith('_date')||key==='next_service'?'date':['amount','rent','area','share','floor','floors_count','units_per_floor','balance'].includes(key)?'number':key==='email'?'email':'text';
 return `<label class="${['description','body','title','terms','notes'].includes(key)?'full':''}">${label}${choices?`<select name="${key}" ${options.optional?'':'required'}>${options.optional?'<option value="">—</option>':''}${choices.map(x=>{const val=Array.isArray(x)?x[0]:(x.value??x);const lbl=Array.isArray(x)?x[1]:(x.label??t(x));return `<option value="${escape(val)}" ${String(val)===String(value)?'selected':''}>${escape(lbl)}</option>`;}).join('')}</select>`:`<input name="${key}" value="${escape(value)}" type="${type}"${ph} ${['amount','rent','area','share','balance'].includes(key)?'min="0.01" step="0.01"':''} ${options.optional?'':'required'} maxlength="4000">`}</label>`;
}

async function editor(entity,record={}){
 try{
   let keys=schemas[entity]||[];
   if(role()==='resident'&&entity==='tickets')keys=['title','description','unit_id','priority'];
   await Promise.all([...new Set(keys.filter(k=>relations[k]).map(k=>relations[k]))].map(rows));

   if (!record.id && keys.includes('property_id') && (!cache.properties || !cache.properties.length)) {
     await uiAlert(
       localText('أضف البرج أولاً', 'Create a Tower First'),
       localText('لا يوجد برج أو عقار مسجل بعد. أضف برجاً أولاً ثم أضف الشقق والسجلات.', 'No tower exists yet. Add a tower first before creating records.'),
       'info'
     );
     navigate('properties');
     return;
   }

   const getChoices = (k) => {
     if (relations[k]) return cache[relations[k]].map(x => ({ value: x.id, label: x.name }));
     if (entity === 'tickets' && k === 'status' && record.id && record.status) {
       const allowedTransitions = {
         open: ['open', 'in_progress', 'assigned'],
         assigned: ['assigned', 'in_progress', 'open'],
         in_progress: ['in_progress', 'resolved', 'assigned'],
         resolved: ['resolved', 'closed', 'in_progress'],
         closed: ['closed']
       };
       return allowedTransitions[record.status] || enums.tickets.status;
     }
     return enums[entity]?.[k];
   };

   const getPlaceholder = (k) => {
     if (entity === 'units' && k === 'unit_number') return localText('مثال: 101', 'e.g. 101');
     if (entity === 'units' && k === 'name') return localText('اختياري — يُملأ تلقائياً برقم الشقة', 'Optional — auto-filled from apartment #');
     if (entity === 'properties' && k === 'name') return localText('مثال: برج النيل السكني', 'e.g. Nile Residence Tower');
     if (entity === 'properties' && k === 'instapay_id') return 'tower@instapay';
     if (entity === 'properties' && k === 'wallet_number') return '01000000000';
     return '';
   };

   const fieldsMarkup = keys.map(k => {
     const defaultVal = record[k] ?? (!record.id && k === 'property_id' ? (cache.properties?.[0]?.id || '') : '');
     const isOpt = optional.has(k) || (entity === 'invoices' && k === 'unit_id') || (entity === 'units' && k === 'name');
     return field(k, defaultVal, {
       optional: isOpt,
       choices: getChoices(k),
       placeholder: getPlaceholder(k)
     });
   }).join('') + (entity === 'tickets' && record.id ? `
     <div class="scope-note full" style="margin-top:6px">
       ℹ️ ${localText('تسلسل حالات التذكرة: مفتوح ⬅️ جارٍ العمل ⬅️ تم الحل ⬅️ إغلاق نهائي', 'Workflow: Open -> In Progress -> Resolved -> Closed')}
     </div>
   ` : '');

   modal(t(entity), fieldsMarkup, b => {
     if (entity === 'units' && !b.name?.trim() && b.unit_number?.trim()) {
       b.name = localText('شقة ', 'Unit ') + b.unit_number.trim();
     }
     return api(entity + (record.id ? '/' + record.id : ''), {
       method: record.id ? 'PATCH' : 'POST',
       body: JSON.stringify(b)
     });
   });
 }catch(e){toast(e.message);}
}

async function perform(fn){try{await fn();toast(t('saved'));cache={};await render();}catch(e){toast(e.message);}}

function collection(id){
 modal(t('collect'),field('amount')+field('reference'),b=>api('invoices/'+id+'/collect',{method:'POST',body:JSON.stringify(b)}));
}

async function handleQuickAction(action){
 if(action==='collect'){
   const invoices=(await rows('invoices')).filter(i=>i.status==='issued');
   const opts=invoices.map(i=>({value:i.id,label:`${i.number} · ${money(i.amount)}`}));
   modal(t('quick_collect'),field('invoice_id','',{choices:opts})+field('amount')+field('reference'),b=>api(`invoices/${b.invoice_id}/collect`,{method:'POST',body:JSON.stringify({amount:b.amount,reference:b.reference})}));
 }else if(action==='expense'){
   editor('expenses');
 }else if(action==='submit_proof'){
   editor('payment_proofs');
 }else if(action==='new_ticket'){
   editor('tickets');
 }else if(action==='new_support'){
   editor('support_tickets');
 }else if(action==='units_batch'){
   const props=await rows('properties');
   if (!props.length) {
     await uiAlert(localText('أضف البرج أولاً', 'Add a Tower First'), localText('يجب إضافة برج سكني واحد على الأقل قبل توليد الشقق.', 'Please add at least one tower before generating units.'), 'info');
     navigate('properties');
     return;
   }
   const opts=props.map(p=>({value:p.id,label:p.name}));
   const typeOpts=[{value:'owned',label:localText('وحدات تمليك','Owned units')},{value:'rental',label:localText('وحدات إيجار','Rental units')}];
   modal(localText('⚡ توليد أدوار وشقق دفعة واحدة','Batch Generate Units'),field('property_id',props[0].id,{choices:opts})+field('floors_count','5')+field('units_per_floor','4')+field('ownership_type','owned',{choices:typeOpts})+field('prefix','',{optional:true,placeholder:localText('اختياري، مثال: A أو شقة','Optional, e.g. A')}),b=>api(`properties/${b.property_id}/units_batch`,{method:'POST',body:JSON.stringify({floors:b.floors_count,units_per_floor:b.units_per_floor,prefix:b.prefix,ownership_type:b.ownership_type})}));
 }
}

async function journalForm(){
 try{
   const accounts=await rows('accounts');
   const opts=accounts.map(x=>({value:x.id,label:x.code+' · '+x.name}));
   modal(t('journals'),field('description')+field('debit_account','',{choices:opts})+field('credit_account','',{choices:opts})+field('amount'),b=>api('journals',{method:'POST',body:JSON.stringify({description:b.description,lines:[{account_id:b.debit_account,debit:b.amount},{account_id:b.credit_account,credit:b.amount}]})}));
 }catch(e){toast(e.message);}
}

async function members(){
 const data=await api('members');
 $('#content').innerHTML=head(t('members'),role()==='admin'?`<button class="primary" id="addmember">＋ ${t('add')}</button>`:'')+`
   <div class="card">${data.map(x=>`<div class="listrow"><div><b>${escape(x.name)}</b><p class="muted">${escape(x.email)}</p></div><span class="badge">${t(x.role)}</span></div>`).join('')}</div>
 `;
 if($('#addmember'))$('#addmember').onclick=async()=>{
   try{
     await rows('parties');
     modal(t('members'),`<p class="muted full">${lang==='ar'?'يجب أن ينشئ المستخدم حسابه أولًا. اربط الساكن بسجل المالك/المستأجر لإتاحة وحدته وفواتيره.':'The user must register first. Link residents to their record for unit and invoice access.'}</p>`+field('email')+field('role','viewer',{choices:['viewer','resident','technician','accountant','manager','admin']})+field('party_id','',{optional:true,choices:cache.parties.map(x=>({value:x.id,label:x.name}))}),b=>api('members',{method:'POST',body:JSON.stringify(b)}));
   }catch(e){toast(e.message);}
 };
}

function settings(){
 $('#content').innerHTML=head(t('settings'))+`
   <div class="card">
     <h2>${escape(me.organizations.find(x=>x.id===org)?.name)}</h2>
     <p>${escape(me.user.email)}</p>
     <p class="muted">${lang==='ar'?'المؤسسات والأبراج معزولة إداريًا وماليًا. التحويل بين الأبراج ممنوع منعًا باتًا. القيود المرحلة غير قابلة للتعديل.':'Towers and organizations are strictly isolated financially and administratively. Inter-tower transfers are forbidden.'}</p>
     <button id="neworg">${lang==='ar'?'إنشاء مؤسسة إضافية':'Create another workspace'}</button>
   </div>
   <div class="notice">
     ${lang==='ar'?'TowerFlow Free مجاني بالكامل للأبد لجميع الوظائف. النسخة التجارية تقدم دعمًا فنيًا ذا أولوية وإعدادًا مخصصًا ومستوى خدمة SLA.':'TowerFlow Free is completely free forever for all tower operations. Commercial edition offers priority SLAs and dedicated assistance.'}
   </div>
 `;
 $('#neworg').onclick=()=>modal(t('organization'),field('name'),async b=>{await api('organizations',{method:'POST',body:JSON.stringify(b)});me=await api('me');});
}

theme();
boot();


async function collectionsView(){
  const month = localStorage.tfCollectionMonth || new Date().toISOString().slice(0, 7);
  let viewMode = localStorage.tfCollectionView || 'cards';
  let filterState = localStorage.tfCollectionFilter || 'all';
  let queryText = '';
  const data = await api('collections/monthly?month=' + month);
  const s = data.summary || {};
  const allUnits = data.units || [];

  const parts = month.split('-');
  const mNum = parseInt(parts[1], 10) || 1;
  const monthNamesAr = ['', 'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const monthNamesEn = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthDisplay = (lang === 'ar' ? monthNamesAr[mNum] : monthNamesEn[mNum]) + ' ' + parts[0];

  const shift = (offset) => {
    let y = parseInt(parts[0], 10);
    let m = parseInt(parts[1], 10) + offset;
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    return y + '-' + (m < 10 ? '0' + m : m);
  };

  const paidCount = allUnits.filter(u => u.is_paid).length;
  const unpaidCount = allUnits.filter(u => !u.is_paid).length;
  const getFiltered = () => allUnits.filter(u => {
    if (filterState === 'paid' && !u.is_paid) return false;
    if (filterState === 'unpaid' && u.is_paid) return false;
    if (queryText) {
      const q = queryText.toLowerCase();
      const hay = [u.unit_number, u.unit_name, u.resident_name, u.resident_phone, u.receipt_reference].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const renderTable = (list) => `
    <div class="tablewrap">
      <table>
        <thead>
          <tr>
            <th>${t('unit')}</th>
            <th>${localText('الساكن / المالك','Resident / Owner')}</th>
            <th>${localText('المبلغ الشهري','Monthly Fee')}</th>
            <th>${t('status')}</th>
            <th>${localText('بيانات السداد','Payment Details')}</th>
            <th>${localText('إجراء','Action')}</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(u => {
            let resDisplay = u.resident_name;
            if (!resDisplay || resDisplay.includes('شاغرة') || resDisplay === 'vacant') {
              resDisplay = localText('مالك الوحدة (تمليك)', 'Unit Owner (Owned)');
            }
            const occState = u.occupancy_state || 'residing';
            const cleanPhone = (u.resident_phone || '').replace(/[^0-9]/g, '');
            const waPhone = cleanPhone.startsWith('0') ? '20' + cleanPhone.substring(1) : cleanPhone;
            const unitLabel = u.unit_number || u.unit_name;
            const waMsg = u.is_paid
              ? localText('مرحباً ساكن شقة ' + unitLabel + '، تم استلام اشتراك صيانة شهر ' + month + ' بسند رقم ' + (u.receipt_reference || '-') + '. شكراً لتعاونكم - إدارة البرج.', 'Dues received.')
              : localText('مرحباً ساكن شقة ' + unitLabel + '، نذكركم بسداد اشتراك صيانة شهر ' + month + ' بمبلغ ' + u.monthly_fee + ' ج.م. شاكرين حسن تعاونكم - إدارة البرج.', 'Dues reminder.');

            return `
            <tr>
              <td><strong>${localText('شقة','Unit')} ${escape(unitLabel)}</strong><br><small class="muted">${localText('طابق','Floor')} ${u.floor||0} · ${localText('تمليك','Owned')}</small></td>
              <td>
                <strong>${escape(resDisplay)}</strong><br>
                <small class="muted">${occBadgeHtml(occState, true)}${u.resident_phone?' · 📞 '+escape(u.resident_phone):''}</small>
                ${!u.party_id ? `<br><button type="button" class="ghost micro btn-assign-owner" data-unit="${escape(u.unit_id)}" data-name="${escape(unitLabel)}" data-kind="owner" data-occ="${escape(occState)}" style="margin-top:4px">${localText('👤 تعيين المالك','👤 Assign Owner')}</button>` : ''}
              </td>
              <td><strong>${money(u.monthly_fee)}</strong></td>
              <td>${u.is_paid?'<span class="badge ok">'+localText('تم السداد','Paid')+'</span>':'<span class="badge warn">'+localText('غير مسدد','Unpaid')+'</span>'}</td>
              <td>${u.is_paid?`<small>🧾 ${escape(cleanRef(u.receipt_reference))}<br>${escape(String(u.collected_at||'').slice(0,10))}</small>`:'-'}</td>
              <td>
                <div class="actions">
                  ${u.is_paid?'<span class="muted">'+localText('مكتمل','Done')+'</span>':`<button type="button" class="primary small btn-quick-collect" data-unit="${escape(u.unit_id)}" data-name="${escape(unitLabel)}" data-res="${escape(resDisplay)}" data-fee="${u.monthly_fee}" data-has-party="${u.party_id ? '1' : '0'}" data-occ="${escape(occState)}">⚡ ${localText('تحصيل فوري','Quick Collect')}</button>`}
                  ${u.resident_phone ? `<a href="https://api.whatsapp.com/send?phone=${encodeURIComponent(waPhone)}&text=${encodeURIComponent(waMsg)}" target="_blank" rel="noopener noreferrer" class="button small whatsapp-btn" title="${localText('مراسلة على واتساب','WhatsApp message')}">💬 ${localText('واتساب','WhatsApp')}</a>` : ''}
                </div>
              </td>
            </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;

  $('#content').innerHTML = head(
    t('collections'),
    `<button class="primary" id="btn-batch-generate">${localText('⚡ توليد مطالبات الشهر','⚡ Generate Monthly Dues')}</button>`
  ) + `
    ${data.property_settings && (data.property_settings.instapay_id || data.property_settings.wallet_number) ? `
      <div class="tower-payment-banner" style="margin-top:0;margin-bottom:1.25rem">
        <div>
          <div class="tower-payment-title">⚡ ${localText('قنوات التحصيل الإلكتروني للبرج:','Tower Electronic & InstaPay Channels:')}</div>
          <div class="tower-payment-channels">
            ${data.property_settings.instapay_id ? `
              <div class="tower-channel-item">
                <span class="tower-channel-label">${localText('إنستاباي (InstaPay IPA):','InstaPay IPA:')}</span>
                <div class="channel-copy-row"><span class="tower-channel-val">${escape(data.property_settings.instapay_id)}</span><button type="button" class="ghost micro" data-copy="${escape(data.property_settings.instapay_id)}">${localText('نسخ','Copy')}</button></div>
              </div>
            ` : ''}
            ${data.property_settings.wallet_number ? `
              <div class="tower-channel-item">
                <span class="tower-channel-label">${localText('محفظة إلكترونية:','E-Wallet Mobile:')}</span>
                <div class="channel-copy-row"><span class="tower-channel-val">${escape(data.property_settings.wallet_number)}</span><button type="button" class="ghost micro" data-copy="${escape(data.property_settings.wallet_number)}">${localText('نسخ','Copy')}</button></div>
              </div>
            ` : ''}
          </div>
        </div>
        <button class="ghost small" data-go="properties">${localText('⚙️ تعديل بيانات الدفع','Edit Info')}</button>
      </div>
    ` : ''}

    <div class="month-toolbar">
      <div class="month-pill-nav">
        <button type="button" class="month-btn" id="btn-prev-month">${lang==='ar'?'› ':'‹ '}${localText('السابق','Prev')}</button>
        <span class="current-month">📅 ${monthDisplay}</span>
        <button type="button" class="month-btn" id="btn-next-month">${localText('التالي','Next')}${lang==='ar'?' ‹':' ›'}</button>
      </div>

      <div class="view-switch">
        <button type="button" class="view-btn ${viewMode==='cards'?'active':''}" id="btn-view-cards">🎴 ${localText('كروت','Cards')}</button>
        <button type="button" class="view-btn ${viewMode==='table'?'active':''}" id="btn-view-table">📋 ${localText('جدول','Table')}</button>
      </div>
    </div>

    <div class="kpi-grid">
      <article class="kpi">
        <div class="kpi-top">
          <h3>${localText('إجمالي المطلوب','Total Due')}</h3>
          <span class="kpi-top-icon">💰</span>
        </div>
        <b>${money(s.total_due||0)}</b>
        <div class="kpi-foot"><span>🏢</span> ${localText('اشتراكات صيانة وخدمات البرج','Tower maintenance dues')}</div>
      </article>

      <article class="kpi">
        <div class="kpi-top">
          <h3>${localText('المحصل فعلياً','Collected')}</h3>
          <span class="kpi-top-icon" style="background:var(--success-bg);color:var(--success)">✅</span>
        </div>
        <b style="color:var(--success)">${money(s.total_collected||0)}</b>
        <div class="kpi-foot"><span class="dot" style="background:var(--success)"></span> ${localText('نسبة التحصيل: ','Collection rate: ')}<strong>${s.collection_rate||0}%</strong></div>
      </article>

      <article class="kpi">
        <div class="kpi-top">
          <h3>${localText('المتبقي للتحصيل','Remaining')}</h3>
          <span class="kpi-top-icon" style="background:var(--danger-bg);color:var(--danger)">⏳</span>
        </div>
        <b style="color:var(--danger)">${money(s.total_remaining||0)}</b>
        <div class="kpi-foot"><span class="dot" style="background:var(--danger)"></span> ${localText('مستحقات معلقة غير مسددة','Pending uncollected dues')}</div>
      </article>

      <article class="kpi">
        <div class="kpi-top">
          <h3>${localText('الوحدات المأهولة','Occupancy')}</h3>
          <span class="kpi-top-icon">🚪</span>
        </div>
        <b>${s.occupied_units||0} <span style="font-size:0.7em;font-weight:600;color:var(--text-muted)">/ ${s.total_units||0}</span></b>
        <div class="kpi-foot"><span>🟢</span> ${localText('وحدات مشغولة ومسجلة','Registered units')}</div>
      </article>
    </div>

    <div class="collections-filter-bar">
      <div class="search-wrap">${icon('search',17)}<input id="col-search" class="search" placeholder="${localText('ابحث برقم الشقة أو اسم الساكن…','Search unit or resident…')}"></div>
      <div class="filter-pills">
        <button type="button" class="filter-pill ${filterState==='all'?'is-active':''}" id="filter-all">${localText('الكل','All')} (${allUnits.length})</button>
        <button type="button" class="filter-pill warn ${filterState==='unpaid'?'is-active':''}" id="filter-unpaid">${localText('غير مسدد','Unpaid')} (${unpaidCount})</button>
        <button type="button" class="filter-pill ok ${filterState==='paid'?'is-active':''}" id="filter-paid">${localText('مسدد','Paid')} (${paidCount})</button>
      </div>
    </div>

    <div id="units-view-container"></div>
  `;

  const drawUnits = () => {
    const filteredUnits = getFiltered();
    const box = $('#units-view-container');
    if (!filteredUnits.length) {
      box.innerHTML = allUnits.length === 0
        ? `<div class="card">${emptyState('units', canWrite('units'))}</div>`
        : `<div class="card" style="text-align:center;padding:2rem;color:var(--text-muted)">${localText('لا توجد شقق مطابقة للبحث أو الفلتر المحدد.', 'No units matching the current filter.')}</div>`;
      return;
    }
    box.innerHTML = viewMode === 'cards'
      ? `<div class="units-grid">${filteredUnits.map(u => renderUnitCollectionCard(u, month, monthDisplay, true)).join('')}</div>`
      : `<article class="card">${renderTable(filteredUnits)}</article>`;

    document.querySelectorAll('.btn-assign-owner').forEach(btn => {
      btn.onclick = () => openAssignOwnerModal(btn.dataset.unit, btn.dataset.name, btn.dataset.occ, collectionsView);
    });
    bindQuickCollectButtons(month, collectionsView);
  };

  drawUnits();
  bindCopyButtons();

  $('#col-search').oninput = (e) => { queryText = e.target.value.trim(); drawUnits(); };
  $('#btn-prev-month').onclick = () => { localStorage.tfCollectionMonth = shift(-1); collectionsView(); };
  $('#btn-next-month').onclick = () => { localStorage.tfCollectionMonth = shift(1); collectionsView(); };

  $('#btn-view-cards').onclick = () => { localStorage.tfCollectionView = 'cards'; collectionsView(); };
  $('#btn-view-table').onclick = () => { localStorage.tfCollectionView = 'table'; collectionsView(); };

  $('#filter-all').onclick = () => { localStorage.tfCollectionFilter = 'all'; collectionsView(); };
  $('#filter-unpaid').onclick = () => { localStorage.tfCollectionFilter = 'unpaid'; collectionsView(); };
  $('#filter-paid').onclick = () => { localStorage.tfCollectionFilter = 'paid'; collectionsView(); };

  $('#btn-batch-generate').onclick = async () => {
    const fee = await uiPrompt(
      localText('توليد مطالبات اشتراك الصيانة والخدمات', 'Generate Monthly Maintenance Dues'),
      localText('أدخل قيمة اشتراك الصيانة والخدمات الشهري المستحق على الشقق (بالجنيه المصري):', 'Enter default monthly maintenance fee for units (EGP):'),
      '500',
      { inputType: 'number', confirmText: localText('توليد المطالبات الآن', 'Generate Now'), icon: '⚡' }
    );
    if (!fee) return;
    try {
      const res = await api('collections/generate-month', { method: 'POST', body: JSON.stringify({ month, default_fee: fee }) });
      if (res.generated_count === 0 && allUnits.some(u => !u.party_id)) {
        await uiAlert(
          localText('يلزم تعيين المالك أولاً', 'Assign Owners First'),
          localText('تم تخطي الشقق التي لم يُعيَّن لها مالك أو ساكن بعد. اضغط «تعيين الساكن» أو «تحصيل فوري» على أي شقة لتعيين المالك مباشرة.', 'Unassigned units were skipped. Click "Assign" or "Quick Collect" on a unit to link its owner/resident.'),
          'info'
        );
      } else {
        toast(localText('تم توليد ' + res.generated_count + ' مطالبة بنجاح', 'Generated ' + res.generated_count + ' dues successfully'));
      }
      collectionsView();
    } catch (err) {
      uiAlert(localText('تعذر توليد المطالبات', 'Generation Error'), err.message, 'danger');
    }
  };
}
