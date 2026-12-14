package com.pocketrate

import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.util.Base64
import androidx.activity.ComponentActivity
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.google.zxing.BarcodeFormat
import com.google.zxing.qrcode.QRCodeWriter
import kotlinx.coroutines.*
import java.net.URL
import java.math.BigDecimal
import java.math.RoundingMode
import java.util.UUID
import org.json.JSONObject

const val HOST = "https://pocketrate-sol.victoriousrose7.chatgpt.site"
private val forest=Color(0xff103730)
private val lime=Color(0xffc1fc66)
private val paper=Color(0xfff8f7ef)
private val currencies=listOf("MYR","USD","SGD","EUR","GBP","JPY")
private fun seconds()=System.currentTimeMillis()/1000
private data class Ticket(val url:String,val message:String,val key:String,val time:Long)
private fun load():JSONObject? {
    // The fallback uses the keyless public endpoint only. No credentials in the client.
    for (uri in listOf(HOST+"/rates","https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=myr,usd,sgd,eur,gbp,jpy&include_last_updated_at=true")){
        try {
            val cn=URL(uri).openConnection()
            cn.connectTimeout=3200
            cn.readTimeout=4000
            val data=JSONObject(cn.getInputStream().bufferedReader().use { it.readText() })
            val rate=data.optJSONObject("solana")?:data
            if(currencies.all { rate.optDouble(it.lowercase())>0 } && seconds()-rate.getLong("last_updated_at") in -60L..300L)return rate
        }catch(_:Exception){}
    }
    return null
}
private fun qr(text:String):Bitmap{
    val m=QRCodeWriter().encode(text,BarcodeFormat.QR_CODE,720,720)
    val a=IntArray(m.width*m.height){if(m[it%m.width,it/m.width])0xff0b2925.toInt() else -1}
    return Bitmap.createBitmap(a,m.width,m.height,Bitmap.Config.ARGB_8888)
}
@Composable
fun Desk(activity:ComponentActivity,vm:MainViewModel,state:WalletUiState,padding:PaddingValues){
    var fiat by remember { mutableStateOf("MYR") }
    var price by remember { mutableStateOf("25.00") }
    var data by remember { mutableStateOf<JSONObject?>(null) }
    var loading by remember { mutableStateOf(false) }
    var refresh by remember { mutableIntStateOf(0) }
    var now by remember { mutableLongStateOf(seconds()) }
    var issued by remember { mutableLongStateOf(0) }
    var signed by remember { mutableStateOf("") }
    var signer by remember { mutableStateOf("") }
    var receipt by remember { mutableStateOf("") }
    val tickets=remember { mutableStateListOf<Ticket>() }
    var history by remember { mutableStateOf(false) }
    var retry by remember { mutableStateOf(false) }
    val scroll=rememberScrollState()
    val scope=rememberCoroutineScope()
    LaunchedEffect(refresh){
        loading=true
        val result=withContext(Dispatchers.IO){load()}
        now=seconds()
        retry=result==null
        if(result!=null || now-(data?.optLong("last_updated_at")?:0)>300L)data=result
        loading=false
    }
    LaunchedEffect(Unit){
        while(true){
            now=seconds()
            if(!loading && !retry && receipt.isEmpty() && !history && data!=null && now-data!!.optLong("last_updated_at")>=240L){
                refresh++
                delay(45000L)
            }else delay(1000L)
        }
    }
    LaunchedEffect(state.message,state.isLoading){
        val result=state.message?:""
        if(!state.isLoading && result.startsWith("Signature: ") && signed.isNotBlank() && state.address==signer){
            val b64=Base64.encodeToString(signed.toByteArray(),Base64.NO_WRAP or Base64.NO_PADDING or Base64.URL_SAFE)
            receipt=HOST+"/#"+b64+"."+signer+"."+result.removePrefix("Signature: ")
            tickets.add(0,Ticket(receipt,signed,signer,issued))
            if(tickets.size>5)tickets.removeAt(5)
            history=false
            scroll.scrollTo(0)
        }
    }
    val rate=data?.optString(fiat.lowercase())?.toBigDecimalOrNull()
    val asof=data?.optLong("last_updated_at")?:0
    val valid=now-asof in -60L..300L
    val amount=price.toBigDecimalOrNull()
    val sol=if(amount!=null && rate!=null && amount>BigDecimal.ZERO && rate>BigDecimal.ZERO && valid)amount.divide(rate,9,RoundingMode.HALF_UP).toPlainString().takeUnless { it=="0.000000000" } else null
    val address=state.address
    Column(Modifier.fillMaxSize().background(forest).padding(padding).verticalScroll(scroll).padding(20.dp),verticalArrangement=Arrangement.spacedBy(14.dp)){
        Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.SpaceBetween){
            Text("PocketRate",fontSize=27.sp,fontWeight=FontWeight.Black,color=paper)
            Text("DEVNET",fontSize=12.sp,fontWeight=FontWeight.Bold,letterSpacing=2.sp,color=lime)
        }
        if(history){
            Text("Recent quotes",fontSize=26.sp,fontWeight=FontWeight.SemiBold,color=paper)
            Text("Last five on this screen. Closing the session clears them.",color=paper,fontSize=15.sp)
            for(ticket in tickets){
                val fields=ticket.message.split("|")
                val left=(ticket.time+120-now).coerceIn(0L,120L)
                Column(Modifier.fillMaxWidth().background(paper,RoundedCornerShape(12.dp)).clickable{
                    signed=ticket.message
                    issued=ticket.time
                    signer=ticket.key
                    receipt=ticket.url
                    history=false
                    scope.launch { scroll.scrollTo(0) }
                }.padding(16.dp)){
                    Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween){
                        Text(fields[1]+" "+fields[2],color=forest,fontSize=20.sp,fontWeight=FontWeight.Bold)
                        Text(if(left>0)left.toString()+"s left" else "Expired",color=forest)
                    }
                    Text(fields[4]+" SOL  ·  #"+fields[7],color=forest,fontSize=14.sp)
                }
            }
            Button(onClick={history=false},colors=ButtonDefaults.buttonColors(containerColor=lime,contentColor=forest),modifier=Modifier.fillMaxWidth().height(50.dp)){ Text("Back to counter") }
            TextButton(onClick={tickets.clear();history=false},modifier=Modifier.fillMaxWidth()){Text("Clear recent quotes",color=paper)}
        }else if(receipt.isNotBlank()){
            val remaining=(issued+120-now).coerceIn(0L,120L)
            Column(Modifier.fillMaxWidth().background(paper,RoundedCornerShape(24.dp)).padding(18.dp),horizontalAlignment=Alignment.CenterHorizontally,verticalArrangement=Arrangement.spacedBy(7.dp)){
                Text(if(remaining>0)"Scan to verify" else "Quote expired",fontWeight=FontWeight.Bold,fontSize=25.sp,color=forest)
                Text(signed.split("|")[1]+" "+signed.split("|")[2]+"  /  "+signed.split("|")[4]+" SOL",color=forest,fontSize=15.sp)
                Image(remember(receipt){qr(receipt).asImageBitmap()},"Signed quote QR",Modifier.size(250.dp))
                LinearProgressIndicator(progress={remaining/120f},modifier=Modifier.fillMaxWidth(),color=forest,trackColor=Color.LightGray)
                Text("#"+signed.split("|")[7]+" · "+remaining+"s left",color=forest,fontWeight=FontWeight.Bold)
                Text(signer.take(6)+"…"+signer.takeLast(6)+"  ·  No funds moved",color=forest,fontSize=13.sp)
            }
            Button(onClick={
                activity.startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply{
                    type="text/plain";putExtra(Intent.EXTRA_TEXT,receipt)
                },"Share signed quote"))
            },enabled=remaining>0,colors=ButtonDefaults.buttonColors(containerColor=lime,contentColor=forest),modifier=Modifier.fillMaxWidth().height(52.dp)){Text("Share quote",fontWeight=FontWeight.Bold)}
            TextButton(onClick={receipt="";signed="";refresh++},modifier=Modifier.fillMaxWidth()){Text("New quote",color=paper)}
        }else{
            Text("How much is the sale?",color=paper,fontSize=20.sp,lineHeight=25.sp)
            Column(Modifier.fillMaxWidth().background(paper,RoundedCornerShape(24.dp)).padding(18.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
                Text("LOCAL PRICE",fontSize=12.sp,letterSpacing=1.6.sp,color=forest,fontWeight=FontWeight.Bold)
                OutlinedTextField(value=price,onValueChange={if(!state.isLoading && it.matches(Regex("[0-9]{0,7}([.][0-9]{0,2})?")))price=it},singleLine=true,prefix={Text(fiat,color=forest)},modifier=Modifier.fillMaxWidth(),keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Decimal),textStyle=LocalTextStyle.current.copy(fontSize=26.sp,fontWeight=FontWeight.Bold,color=forest),shape=RoundedCornerShape(14.dp))
                for(group in currencies.chunked(3))Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(6.dp)){
                    for(code in group)Button(enabled=!state.isLoading,onClick={fiat=code},contentPadding=PaddingValues(2.dp),modifier=Modifier.weight(1f).height(46.dp),colors=ButtonDefaults.buttonColors(containerColor=if(fiat==code)forest else Color(0xffdfe7df),contentColor=if(fiat==code)paper else forest)){Text(code)}
                }
                HorizontalDivider()
                Text(if(loading)"Looking up SOL…" else if(sol!=null)sol+" SOL" else if(!valid)"Refresh the rate" else "Enter a price",fontSize=23.sp,fontWeight=FontWeight.Bold,color=forest)
                Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.SpaceBetween){
                    Text(if(valid)"1 SOL = "+rate+" "+fiat+"\n"+(now-asof).coerceAtLeast(0)+"s ago" else "No fresh rate",fontSize=13.sp,color=forest,lineHeight=18.sp)
                    TextButton(onClick={refresh++},enabled=!loading){Text("Refresh",color=forest)}
                }
            }
            if(retry)Text(if(valid)"Update failed. Previous rate still within five minutes." else "Price feed unavailable. Check your connection and tap Refresh.",color=Color(0xffffcb92),fontSize=14.sp)
            Text("Quote lasts two minutes. No payment or transfer.",color=paper,fontSize=14.sp,lineHeight=19.sp)
            Button(onClick={
                if(address==null)vm.connect(activity)
                else if(sol!=null&&seconds()-asof in -60L..300L){
                    issued=seconds();signer=address
                    signed=listOf("PocketRate v1 DEVNET quote only",fiat,price,rate.toString(),sol,asof,issued,UUID.randomUUID().toString().take(8)).joinToString("|")
                    vm.signMessage(activity,signed)
                }
            },enabled=!state.isLoading&&(address==null||sol!=null&&!loading),modifier=Modifier.fillMaxWidth().height(52.dp),colors=ButtonDefaults.buttonColors(containerColor=lime,contentColor=forest)){Text(if(state.isLoading)"Waiting for wallet…" else if(address==null)"Connect with Seeker" else "Sign quote",fontWeight=FontWeight.Bold,fontSize=17.sp)}
            if(address!=null)Text("Disconnect  ·  "+address.take(5)+"…"+address.takeLast(5),color=paper,modifier=Modifier.clickable{tickets.clear();vm.disconnect()}.padding(4.dp))
            if(tickets.isNotEmpty())TextButton(onClick={history=true;scope.launch {scroll.scrollTo(0)}},enabled=!state.isLoading,modifier=Modifier.fillMaxWidth()){
                Text("Recent quotes ("+tickets.size+")",color=lime)
            }
            state.message?.takeUnless{it.startsWith("Signature: ")}?.let{Text(it,color=Color(0xffffcb92))}
        }
        Text("Powered by CoinGecko API",fontSize=13.sp,color=lime,modifier=Modifier.clickable{activity.startActivity(Intent(Intent.ACTION_VIEW,Uri.parse("https://www.coingecko.com/en/api")))})
    }
}

