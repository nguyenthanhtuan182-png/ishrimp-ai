/* iSHRIMP AI - Weather advisory add-on (read-only, isolated)
   Does not modify AI Risk, Firebase, ESP32 controls, sensors or farm records. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let lastKey = '', busy = false;
  const set = (id, value) => { const el=$(id); if(el) el.textContent=value; };
  const showError = msg => { $('waStatus').hidden=false; $('waStatus').textContent=msg; $('waContent').hidden=true; };
  const codeText = c => ({0:'Trời quang',1:'Ít mây',2:'Có mây',3:'Nhiều mây',45:'Sương mù',48:'Sương mù',51:'Mưa phùn',53:'Mưa phùn',55:'Mưa phùn',61:'Mưa',63:'Mưa',65:'Mưa lớn',80:'Mưa rào',81:'Mưa rào',82:'Mưa rào mạnh',95:'Dông',96:'Dông',99:'Dông mạnh'}[Number(c)] || 'Có mây / thời tiết biến đổi');
  function coords(){
    const name=$('farmName')?.value?.trim() || 'Vùng nuôi đang chọn';
    const lat=Number($('farmLat')?.value), lon=Number($('farmLng')?.value);
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat < -90||lat > 90||lon < -180||lon > 180||$('farmLat')?.value===''||$('farmLng')?.value==='') return null;
    return {name,lat,lon,key:`${lat.toFixed(5)},${lon.toFixed(5)}`};
  }
  function addAdvice(text){const li=document.createElement('li');li.textContent=text;$('waAdvice').appendChild(li);}
  function render(d){
    const c=d.current||{}, h=d.hourly||{}, day=d.daily||{};
    const rain=(h.precipitation||[]).slice(0,24).reduce((a,v)=>a+(Number(v)||0),0);
    const prob=Math.max(0,...(h.precipitation_probability||[]).slice(0,24).map(Number));
    set('waTemp',`${Number(c.temperature_2m||0).toFixed(1)} °C`);set('waHumidity',`${Number(c.relative_humidity_2m||0).toFixed(0)} %`);
    set('waRain',`${Number(c.precipitation||0).toFixed(1)} mm`);set('waWind',`${Number(c.wind_speed_10m||0).toFixed(1)} km/h`);
    set('waRain24',`${rain.toFixed(1)} mm`);set('waRainProb',`${prob.toFixed(0)} %`);set('waGust',`${Number(c.wind_gusts_10m||0).toFixed(1)} km/h`);set('waPressure',`${Number(c.pressure_msl||0).toFixed(0)} hPa`);
    const days=$('waDays');days.replaceChildren();(day.time||[]).forEach((date,i)=>{const card=document.createElement('div');card.className='wa-day';const title=document.createElement('b');title.textContent=i===0?'Hôm nay':i===1?'Ngày mai':new Date(date+'T12:00:00').toLocaleDateString('vi-VN',{weekday:'long',day:'2-digit',month:'2-digit'});const lines=[codeText((day.weather_code||[])[i]),`Nhiệt độ: ${(day.temperature_2m_min||[])[i]}–${(day.temperature_2m_max||[])[i]} °C`,`Mưa: ${Number((day.precipitation_sum||[])[i]||0).toFixed(1)} mm`,`Xác suất mưa cao nhất: ${Number((day.precipitation_probability_max||[])[i]||0)} %`,`Gió tối đa: ${Number((day.wind_speed_10m_max||[])[i]||0).toFixed(1)} km/h`];card.append(title,...lines.map(t=>{const p=document.createElement('div');p.textContent=t;return p;}));days.append(card);});
    const advice=$('waAdvice');advice.replaceChildren();let count=0;
    if(rain>=20||prob>=70){addAdvice('Có tín hiệu mưa đáng chú ý. Kiểm tra bờ ao, cống thoát và nguy cơ nước mặt chảy tràn; sau mưa nên kiểm tra lại độ mặn/TDS và pH.');count++;}
    else if(rain>=5||prob>=50){addAdvice('Có khả năng mưa. Chuẩn bị kiểm tra bờ ao, mực nước và theo dõi các chỉ số nước sau mưa.');count++;}
    if(Number(c.temperature_2m)>=34||Math.max(0,...(day.temperature_2m_max||[]).map(Number))>=36){addAdvice('Dự báo không khí nóng. Tăng cường theo dõi nhiệt độ nước và DO, nhất là buổi chiều và gần sáng; kiểm tra hệ thống sục khí.');count++;}
    else if(Number(c.temperature_2m)>=31){addAdvice('Thời tiết tương đối nóng. Theo dõi nhiệt độ nước và DO thường xuyên hơn.');count++;}
    if(Number(c.wind_gusts_10m)>=35){addAdvice('Gió giật mạnh. Kiểm tra mái che, lưới, tủ điện và các thiết bị ngoài trời.');count++;}
    else if(Number(c.wind_speed_10m)>=25){addAdvice('Gió khá mạnh. Kiểm tra việc cố định vật dụng và thiết bị ngoài trời.');count++;}
    if(!count)addAdvice('Chưa thấy tín hiệu thời tiết nổi bật theo các ngưỡng tham khảo. Tiếp tục duy trì quy trình chăm sóc và theo dõi cảm biến như thường lệ.');
    $('waStatus').hidden=true;$('waContent').hidden=false;set('waUpdated','Cập nhật: '+new Date().toLocaleString('vi-VN'));
  }
  async function refresh(force=false){
    if(busy)return;const f=coords();if(!f){set('waFarm','📍 Chưa có tọa độ vùng nuôi hợp lệ');showError('Vào mục Bản đồ vùng nuôi, chọn vùng đã lưu có vĩ độ và kinh độ. Phân hệ thời tiết chỉ đọc hai ô tọa độ này, không sửa hay lưu dữ liệu vùng nuôi.');return;}
    set('waFarm',`📍 ${f.name} · ${f.lat.toFixed(4)}, ${f.lon.toFixed(4)}`);if(!force&&f.key===lastKey&&$('waContent')&&!$('waContent').hidden)return;
    busy=true;const btn=$('waRefresh');if(btn)btn.disabled=true;showError('Đang lấy dự báo thời tiết...');
    try{const p=new URLSearchParams({latitude:String(f.lat),longitude:String(f.lon),current:'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,pressure_msl',hourly:'precipitation,precipitation_probability',daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max',forecast_days:'3',timezone:'auto'});const res=await fetch('https://api.open-meteo.com/v1/forecast?'+p.toString());if(!res.ok)throw new Error('HTTP '+res.status);render(await res.json());lastKey=f.key;}
    catch(e){console.error('[Weather advisory]',e);showError('Không tải được dự báo thời tiết. Hãy kiểm tra kết nối Internet và thử cập nhật lại. Các chức năng khác của iSHRIMP AI không bị ảnh hưởng.');}
    finally{busy=false;if(btn)btn.disabled=false;}
  }
  document.addEventListener('DOMContentLoaded',()=>{ $('waRefresh')?.addEventListener('click',()=>refresh(true)); $('farmLat')?.addEventListener('change',()=>{lastKey='';});$('farmLng')?.addEventListener('change',()=>{lastKey='';});$('farmName')?.addEventListener('change',()=>{lastKey='';}); });
  // Add-on is passive: poll only the existing form fields; never writes to them.
  window.setInterval(()=>{const f=coords();if(f&&f.key!==lastKey)refresh(false);},2500);
})();
