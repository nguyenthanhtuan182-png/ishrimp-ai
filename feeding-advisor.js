/* iSHRIMP AI - Feed advisory add-on
 * Isolated, read-only advisory. No Firebase writes, no ESP32 commands,
 * no changes to AI Risk or sensor state.
 */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const fmt=(n,d=1)=>Number(n).toLocaleString('vi-VN',{minimumFractionDigits:d,maximumFractionDigits:d});
 const text=(id,v)=>{const e=$(id);if(e)e.textContent=v;};
 const points={
   // Reference points are approximate values from extension/aquaculture manuals.
   // The operator must confirm the applicable manufacturer's feeding chart.
   vannamei:[[5,5.5],[10,4.5],[15,4.0],[20,3.5],[25,2.75],[30,2.0]],
   monodon:[[7,6.4],[11,4.9],[16.5,3.7],[24.3,3.0],[32,2.3]]
 };
 function suggestedRate(species,w){
   const p=points[species]; if(w<p[0][0]||w>p[p.length-1][0])return null;
   for(let i=1;i<p.length;i++){if(w<=p[i][0]){const [x0,y0]=p[i-1],[x1,y1]=p[i];return y0+(y1-y0)*(w-x0)/(x1-x0);}}
   return p[p.length-1][1];
 }
 function li(id,s){const el=$(id);const x=document.createElement('li');x.textContent=s;el.append(x);}
 function read(id){return $(id)?.value??'';}
 function currentSensors(){
   // Read-only best effort. Do not assume missing sensor data is zero.
   const get=(keys)=>{for(const k of keys){const v=Number(window[k]);if(Number.isFinite(v)&&v>0)return v;}return null;};
   return {
     temp:get(['nhietDo','temperature','waterTemperature']),
     do:get(['doSimulated','doValue','dissolvedOxygen']),
     tds:get(['tds','doMan']),
     turbidity:get(['turbidity','doDuc']),
     risk:get(['risk','aiRisk'])
   };
 }
 function weatherSnapshot(){
   // Weather add-on exposes only visible text values; no shared internal state is accessed.
   const val=id=>$(id)?.textContent?.trim()||'';
   return {rain:val('waRain24'),prob:val('waRainProb'),temp:val('waTemp'),wind:val('waWind'),available:!!$('waContent')&&!$('waContent').hidden};
 }
 function calculate(){
   const species=read('faSpecies'),doc=Number(read('faDoc')),w=Number(read('faWeight')),area=Number(read('faArea')),density=Number(read('faDensity')),survival=Number(read('faSurvival'));
   const health=read('faHealth'),tray=read('faTray'),feedType=read('faFeedType');
   const vals=[doc,w,area,density,survival];
   if(vals.some(v=>!Number.isFinite(v)||v<=0)||survival>100||doc>250||w>100){alert('Vui lòng nhập đầy đủ và kiểm tra các thông số đàn tôm hợp lệ.');return;}
   const population=area*density*(survival/100);
   const biomass=population*w/1000;
   const autoRate=suggestedRate(species,w);
   const rateInput=read('faRate').trim();
   if(!rateInput && autoRate===null){alert('Trọng lượng này nằm ngoài khoảng tham chiếu trong công cụ. Vui lòng nhập tỷ lệ cho ăn theo bảng của nhà sản xuất hoặc cán bộ kỹ thuật.');return;}
   let rate=rateInput?Number(rateInput):autoRate;
   if(!Number.isFinite(rate)||rate<0.1||rate>20){alert('Tỷ lệ cho ăn phải từ 0,1 đến 20%.');return;}
   const meals=Number(read('faMeals'));
   let daily=biomass*rate/100;
   const notes=[],env=[],advice=[];
   const s=currentSensors(),weather=weatherSnapshot();
   let status='Ước tính cơ sở – cần đối chiếu sàng ăn và bảng thức ăn.',statusClass='';
   if(health==='weak'){daily*=0.9;notes.push('Sức ăn giảm: công cụ giảm ước tính 10% như một mức thận trọng minh họa; cần kiểm tra sàng ăn và nguyên nhân trước khi áp dụng.');status='Cần theo dõi sát sức ăn';statusClass='warn';}
   if(health==='poor'||health==='sick'){daily*=0.75;notes.push('Tôm ăn rất yếu hoặc có dấu hiệu bệnh: kết quả đã giảm ước tính 25% để nhắc thận trọng, không phải phác đồ điều trị. Ưu tiên kiểm tra sức khỏe, môi trường và liên hệ cán bộ kỹ thuật.');status='Không áp dụng khẩu phần tự động khi tôm bất thường';statusClass='danger';}
   if(tray==='much'){daily*=0.9;notes.push('Sàng còn nhiều thức ăn: minh họa giảm 10% so với mức tính, sau đó phải kiểm tra lại sàng theo quy trình tại trại.');}
   if(tray==='empty'){notes.push('Sàng hết thức ăn: không tự động tăng khẩu phần chỉ từ một lần kiểm tra; xác nhận sức ăn và xu hướng vài lần liên tiếp trước khi điều chỉnh.');}
   if(tray==='small')notes.push('Sàng còn ít thức ăn: giữ mức tham khảo và tiếp tục theo dõi lần kiểm tra kế tiếp.');
   if(s.temp!==null){env.push(`Nhiệt độ nước cảm biến hiện có: ${fmt(s.temp)} °C. Đối chiếu với ngưỡng vận hành của trại.`);if(s.temp<24||s.temp>34){status='Môi trường cần kiểm tra trước khi cho ăn theo kế hoạch';statusClass='warn';advice.push('Nhiệt độ nước ngoài khoảng tham chiếu cấu hình; kiểm tra lại cảm biến và sức ăn, cân nhắc giảm/hoãn cữ theo đánh giá kỹ thuật tại ao.');}}
   if(s.do!==null){env.push(`DO hiện có: ${fmt(s.do,2)} mg/l.`);if(s.do<3){status='Ưu tiên kiểm tra DO và tình trạng tôm';statusClass='danger';advice.push('DO dưới 3 mg/l: ưu tiên xử lý và xác nhận oxy hòa tan theo quy trình an toàn của trại; không xem khẩu phần tính toán là chỉ thị phải cho ăn.');}else if(s.do<5){status='Cần theo dõi DO trước và trong khi cho ăn';statusClass='warn';advice.push('DO dưới 5 mg/l: theo dõi oxy và sức ăn, tránh tăng khẩu phần khi môi trường chưa ổn định.');}}
   if(s.risk!==null){env.push(`AI Risk hiện có: ${fmt(s.risk,0)}/100 (chỉ đọc).`);if(s.risk>=70){status='AI Risk cao – cần kiểm tra ao trước khi cho ăn';statusClass='danger';advice.push('AI Risk từ 70 trở lên: kiểm tra các chỉ số và nguyên nhân cảnh báo; không dựa riêng vào khẩu phần ước tính để quyết định cho ăn.');}}
   if(s.tds!==null)env.push(`TDS hiện có: ${fmt(s.tds,0)} ppm.`);
   if(s.turbidity!==null)env.push(`Độ đục hiện có: ${fmt(s.turbidity,0)} NTU.`);
   if(weather.available){
     env.push(`Thời tiết tham khảo: nhiệt độ không khí ${weather.temp||'chưa có'}, mưa 24 giờ ${weather.rain||'chưa có'}, xác suất mưa cao nhất ${weather.prob||'chưa có'}, gió ${weather.wind||'chưa có'}.`);
     const rainNum=parseFloat((weather.rain||'').replace(',','.'));
     if(Number.isFinite(rainNum)&&rainNum>=20){advice.push('Dự báo mưa đáng kể: theo dõi biến động môi trường và sức ăn sau mưa; không tự điều chỉnh khẩu phần chỉ dựa trên lượng mưa.');status='Thời tiết có mưa – cần theo dõi sau mưa';statusClass='warn';}
   }else{env.push('Chưa có dữ liệu thời tiết trong khung dự báo; kết quả chưa xét yếu tố thời tiết.');}
   if(!env.length)env.push('Chưa đọc được dữ liệu cảm biến; kết quả chỉ dựa trên thông tin đàn tôm người dùng nhập.');
   if(!advice.length)advice.push('Duy trì theo dõi sàng ăn, tăng trưởng và các chỉ số môi trường; cập nhật trọng lượng trung bình định kỳ.');
   if(feedType==='starter')advice.push('Bạn chọn thức ăn viên nhỏ/giai đoạn đầu: kiểm tra kích cỡ viên và độ phù hợp với cỡ miệng tôm theo hướng dẫn nhà sản xuất.');
   else if(feedType==='commercial')advice.push('Chọn cỡ viên, độ đạm và độ bền nước theo trọng lượng tôm và nhãn kỹ thuật của nhà sản xuất; không chọn chỉ theo tên giai đoạn.');
   const schedule=document.createElement('table');schedule.className='fa-schedule';schedule.innerHTML='<thead><tr><th>Cữ</th><th>Tỷ lệ</th><th>Lượng tham khảo</th></tr></thead>';
   const shares=meals===3?[30,30,40]:meals===4?[25,25,25,25]:[20,20,20,20,20];
   const times=meals===3?['06:00','17:00','21:00']:meals===4?['06:00','10:00','17:00','21:00']:['06:00','10:00','14:00','18:00','22:00'];
   const tbody=document.createElement('tbody');
   shares.forEach((share,i)=>{const tr=document.createElement('tr');[times[i],share+'%',fmt(daily*share/100,2)+' kg'].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td);});tbody.append(tr);});schedule.append(tbody);
   $('faSchedule').replaceChildren(schedule);
   text('faPopulation',Math.round(population).toLocaleString('vi-VN')+' con');
   text('faBiomass',fmt(biomass,1)+' kg');
   text('faDailyFeed',fmt(daily,2)+' kg');
   $('faFeedAdvice').textContent=`Tỷ lệ sử dụng: ${fmt(rate,2)}% sinh khối/ngày. ${autoRate===null?'Không có tỷ lệ gợi ý tự động cho cỡ tôm này.':`Mốc tham khảo theo trọng lượng: khoảng ${fmt(autoRate,2)}%.`} Dùng thức ăn công nghiệp phù hợp cỡ tôm; xác nhận hàm lượng dinh dưỡng và kích cỡ viên trên bao bì/bảng của nhà sản xuất.`;
   ['faEnvironment','faAdvice'].forEach(id=>$(id).replaceChildren());
   env.forEach(x=>li('faEnvironment',x));advice.forEach(x=>li('faAdvice',x));
   const caution=$('faCaution');caution.textContent=status+' '+notes.join(' ');caution.className='fa-status '+statusClass;
   $('faResult').hidden=false;
 }
 function reset(){['faDoc','faWeight','faArea','faDensity','faRate'].forEach(id=>$(id).value='');$('faSurvival').value='85';$('faSpecies').value='vannamei';$('faHealth').value='normal';$('faSeason').value='auto';$('faFeedType').value='commercial';$('faMeals').value='4';$('faTray').value='unknown';$('faResult').hidden=true;}
 document.addEventListener('DOMContentLoaded',()=>{$('faCalculate')?.addEventListener('click',calculate);$('faReset')?.addEventListener('click',reset);$('faWeight')?.addEventListener('input',()=>{const w=Number(read('faWeight'));const r=suggestedRate(read('faSpecies'),w);if(r!==null&&!read('faRate'))$('faRate').placeholder=`Gợi ý khoảng ${fmt(r,2)}%`;});$('faSpecies')?.addEventListener('change',()=>{$('faRate').value='';$('faWeight').dispatchEvent(new Event('input'));});});
})();
