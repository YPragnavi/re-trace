package lab.retrace.offline;
import android.app.*;
import android.os.*;
import android.webkit.*;
import android.net.Uri;
import android.view.*;
import android.widget.*;
import android.content.*;
import android.provider.MediaStore;
import java.io.*;
import java.util.*;
public class MainActivity extends Activity {
 WebView w;
 ValueCallback<Uri[]> files;
 static final String HOST="appassets.androidplatform.net";
 @Override public void onCreate(Bundle b){
 super.onCreate(b);
 FrameLayout root=new FrameLayout(this);
 root.setBackgroundColor(0xff0b192c);
 root.setOnApplyWindowInsetsListener((v,i)->{v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;});
 TextView title=new TextView(this);title.setText("RE:TRACE");title.setTextSize(24);title.setTextColor(0xffffffff);title.setGravity(Gravity.CENTER);
 root.addView(title);setContentView(root);
 root.postDelayed(()->{if(!isFinishing()&&!isDestroyed())startWeb(root);},250);
 }
 private void startWeb(FrameLayout root){
 w=new WebView(this);
 root.addView(w);root.requestApplyInsets();
 WebSettings s=w.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setSupportZoom(true);s.setBuiltInZoomControls(true);s.setDisplayZoomControls(false);
 w.setWebViewClient(new WebViewClient(){
 public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req){Uri u=req.getUrl();return !("https".equals(u.getScheme()) && HOST.equals(u.getHost()) && ("/index.html".equals(u.getPath())||"/audit/Audit.html".equals(u.getPath())));}
 public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
 Uri u=req.getUrl();String p=u.getPath();
 if(HOST.equals(u.getHost())&&"https".equals(u.getScheme())&&p!=null&&!p.contains("..")){
 String ext= p.substring(p.lastIndexOf('.')+1);
 String mime=ext.equals("js")?"application/javascript":ext.equals("wasm")?"application/wasm":ext.equals("html")?"text/html":ext.equals("css")?"text/css":ext.equals("json")?"application/json":ext.equals("woff2")?"font/woff2":"application/octet-stream";
 try{return new WebResourceResponse(mime,mime.startsWith("text/")?"UTF-8":null,getAssets().open(p.substring(1)));}catch(IOException e){}
 }
 return new WebResourceResponse("text/plain","UTF-8",404,"Unavailable",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
 }});
 w.setWebChromeClient(new WebChromeClient(){
 public boolean onShowFileChooser(WebView web,ValueCallback<Uri[]> cb, FileChooserParams p){
 if(files!=null)files.onReceiveValue(null);files=cb;
 Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
 try{startActivityForResult(i,7);}catch(Exception ex){files=null;return false;}return true;
 }
 public boolean onConsoleMessage(ConsoleMessage msg){if(msg.messageLevel()==ConsoleMessage.MessageLevel.ERROR)android.util.Log.e("RetraceRuntime",msg.message());return true;}
 });
 w.addJavascriptInterface(new Reports(),"NativeReports");
 w.loadUrl("https://"+HOST+"/index.html");
 }
 public class Reports{
 @JavascriptInterface public void save(String text,boolean plain){
 try{ContentValues cv=new ContentValues();cv.put(MediaStore.Downloads.DISPLAY_NAME,"RETRACE-"+System.currentTimeMillis()+(plain?".txt":".json"));cv.put(MediaStore.Downloads.MIME_TYPE,plain?"text/plain":"application/json");
 Uri uri=getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,cv);
 try(OutputStream os=getContentResolver().openOutputStream(uri)){os.write(text.getBytes("UTF-8"));}
 toast("Report saved to Downloads");}catch(Exception e){toast("Unable to save report");}
 }}
 void toast(String t){runOnUiThread(()->Toast.makeText(this,t,Toast.LENGTH_LONG).show());}
 protected void onActivityResult(int r,int c,Intent d){super.onActivityResult(r,c,d);if(r==7&&files!=null){files.onReceiveValue(c==RESULT_OK&&d!=null&&"content".equals(d.getScheme())?new Uri[]{d.getData()}:null);files=null;}}
 @Override public void onBackPressed(){if(w!=null&&w.canGoBack())w.goBack();else super.onBackPressed();}
}
