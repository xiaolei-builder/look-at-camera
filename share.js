// Native share when available, then clipboard, then a selectable link on restricted origins.
export async function sharePhoto(url,text,message,input) {
  input.hidden=true;
  if(navigator.share) {
    try {await navigator.share({title:'看镜头！',text,url:url.href});return;}
    catch(error){if(error.name==='AbortError')return;}
  }
  try {
    await navigator.clipboard.writeText(url.href);
    message('链接已复制，朋友点开就能接手。');
  }catch{
    input.hidden=false;input.value=url.href;input.focus();input.select();
    message('复制这个链接，请朋友来拍。');
  }
}
