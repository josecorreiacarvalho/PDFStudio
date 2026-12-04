import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SignatureScreen, { type SignatureViewRef } from 'react-native-signature-canvas';
import { AlertaPDF as Alert } from '../components/AlertaPDF';
import PdfEngine, { type PDFSelecionado } from '../modules/pdf-engine';
import { assinarPDF, carregarPDF } from '../services/pdf';
import { salvarNaPastaDestino } from '../services/armazenamento';

type Previa = { uri: string; largura: number; altura: number; total: number };
const clamp = (v: number, max: number) => Math.max(0, Math.min(v, Math.max(0, max)));

export default function Assinar() {
  const router = useRouter();
  const canvas = useRef<SignatureViewRef>(null);
  const [arquivo, setArquivo] = useState<PDFSelecionado | null>(null);
  const [previa, setPrevia] = useState<Previa | null>(null);
  const [pagina, setPagina] = useState(1);
  const [assinatura, setAssinatura] = useState('');
  const [proporcao, setProporcao] = useState(0.4);
  const [tamanho, setTamanho] = useState(0.35);
  const [posicao, setPosicao] = useState({ x: 0.3, y: 0.7 });
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [desenhar, setDesenhar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const escala = previa ? Math.min(area.width / previa.largura, area.height / previa.altura) : 0;
  const w = previa ? previa.largura * escala : 0;
  const h = previa ? previa.altura * escala : 0;
  const sw = Math.min(w * tamanho, h / proporcao);
  const sh = sw * proporcao;
  const sx = clamp(posicao.x * w, w - sw);
  const sy = clamp(posicao.y * h, h - sh);
  const erro = (e: unknown) => Alert.alert('Erro', e instanceof Error ? e.message : String(e));

  async function escolherPDF() {
    setOcupado(true);
    try {
      const r = await PdfEngine.selecionarPDF(false);
      if (r.canceled || !r.assets[0]) return;
      const a = r.assets[0];
      const p = await PdfEngine.renderizarPagina(a.uri, 1);
      setArquivo(a); setPrevia(p); setPagina(1);
    } catch (e) { erro(e); } finally { setOcupado(false); }
  }
  async function mudarPagina(n: number) {
    if (!arquivo || !previa || n < 1 || n > previa.total) return;
    setOcupado(true);
    try { const p = await PdfEngine.renderizarPagina(arquivo.uri, n); setPrevia(p); setPagina(n); }
    catch (e) { erro(e); } finally { setOcupado(false); }
  }
  function receberAssinatura(uri: string) {
    Image.getSize(uri, (width, height) => {
      if (width > 0 && height > 0) { setProporcao(height / width); setAssinatura(uri); setDesenhar(false); }
    }, () => Alert.alert('Erro', 'Não foi possível carregar a assinatura.'));
  }
  async function importar() {
    setOcupado(true);
    try {
      const r = await PdfEngine.selecionarImagens(false);
      if (!r.canceled && r.assets[0]) receberAssinatura(r.assets[0].uri);
    } catch (e) { erro(e); } finally { setOcupado(false); }
  }
  async function finalizar() {
    if (!arquivo || !assinatura || !w || !h) return;
    setOcupado(true);
    try {
      const doc = await carregarPDF(arquivo.uri);
      const p = doc.getPage(pagina - 1);
      const c = p.getCropBox();
      const r = ((p.getRotation().angle % 360) + 360) % 360;
      const pw = r === 90 || r === 270 ? c.height : c.width;
      const ph = r === 90 || r === 270 ? c.width : c.height;
      const uri = await assinarPDF(arquivo.uri, assinatura, pagina, sx / w * pw, sy / h * ph, sw / w * pw);
      const nome = arquivo.name.replace(/\.pdf$/i, '') + '-assinado.pdf';
      Alert.alert('PDF assinado', 'O documento foi assinado com sucesso.', [
        { text: 'Abrir PDF', onPress: () => router.push({ pathname: '/leitor', params: { uri, nome } }) },
        { text: 'Salvar arquivo', onPress: () => { salvarNaPastaDestino(uri, nome).then(r => Alert.alert('Salvo', r.pasta)).catch(erro); } },
        { text: 'Compartilhar', onPress: () => { Sharing.shareAsync(uri, { mimeType: 'application/pdf' }).catch(erro); } },
        { text: 'Fechar', style: 'cancel' },
      ]);
    } catch (e) { erro(e); } finally { setOcupado(false); }
  }
  return <SafeAreaView style={s.safe}>
    <View style={s.header}>
      <Pressable onPress={() => router.back()} style={s.icon}><Ionicons name="arrow-back" size={24} color="#1E293B" /></Pressable>
      <Text style={s.title}>Assinar PDF</Text>
    </View>
    <Pressable disabled={ocupado} style={s.button} onPress={escolherPDF}><Ionicons name="document-outline" size={22} color="#DC2626"/><Text numberOfLines={1} style={[s.text,{flex:1}]}>{arquivo?.name ?? 'Selecionar PDF'}</Text></Pressable>
    <View style={s.preview} onLayout={e => setArea(e.nativeEvent.layout)}>
      {ocupado ? <ActivityIndicator size="large" color="#DC2626"/> : previa && w > 0 && h > 0 ? <View style={{width:w,height:h,backgroundColor:'#FFF'}}>
        <Image source={{uri:previa.uri}} style={StyleSheet.absoluteFill} resizeMode="stretch"/>
        {assinatura ? <View style={StyleSheet.absoluteFill} onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderGrant={e => { const {locationX,locationY}=e.nativeEvent; setPosicao({x:(locationX-sw/2)/w,y:(locationY-sh/2)/h}); }} onResponderMove={e => { const {locationX,locationY}=e.nativeEvent; setPosicao({x:(locationX-sw/2)/w,y:(locationY-sh/2)/h}); }}>
          <View pointerEvents="none" style={{position:'absolute',left:sx,top:sy,width:sw,height:sh,borderWidth:1,borderColor:'#DC2626',borderStyle:'dashed'}}><Image source={{uri:assinatura}} style={{width:'100%',height:'100%'}} resizeMode="stretch"/></View>
        </View> : null}
      </View> : <Text style={s.text}>Selecione um PDF para começar.</Text>}
    </View>
    <View style={s.row}>
      <Pressable disabled={ocupado || pagina<=1} onPress={()=>mudarPagina(pagina-1)} style={s.icon}><Ionicons name="chevron-back" size={24} color={pagina<=1?'#CBD5E1':'#DC2626'}/></Pressable>
      <Text style={s.text}>Página {pagina} de {previa?.total ?? '–'}</Text>
      <Pressable disabled={ocupado || !previa || pagina>=previa.total} onPress={()=>mudarPagina(pagina+1)} style={s.icon}><Ionicons name="chevron-forward" size={24} color={!previa||pagina>=previa.total?'#CBD5E1':'#DC2626'}/></Pressable>
    </View>
    <View style={s.row}>
      <Pressable disabled={ocupado} onPress={()=>setDesenhar(true)} style={[s.button,{flex:1}]}><Ionicons name="pencil-outline" size={21} color="#DC2626"/><Text style={s.text}>Desenhar</Text></Pressable>
      <Pressable disabled={ocupado} onPress={importar} style={[s.button,{flex:1}]}><Ionicons name="image-outline" size={21} color="#DC2626"/><Text style={s.text}>Importar</Text></Pressable>
    </View>
    {assinatura ? <View style={s.row}><Pressable style={s.icon} onPress={()=>setTamanho(v=>Math.max(.05,v-.05))}><Ionicons name="remove" size={25} color="#DC2626"/></Pressable><Text style={s.text}>Tamanho da assinatura</Text><Pressable style={s.icon} onPress={()=>setTamanho(v=>Math.min(1,v+.05))}><Ionicons name="add" size={25} color="#DC2626"/></Pressable></View>:null}
    {assinatura && previa ? <Text style={s.hint}>Toque ou arraste na página para posicionar.</Text>:null}
    <Pressable disabled={ocupado || !arquivo || !assinatura || !w} onPress={finalizar} style={[s.primary,{opacity:ocupado||!arquivo||!assinatura||!w ? 0.5 : 1}]}><Text style={s.white}>Assinar PDF</Text></Pressable>
    <Modal visible={desenhar} animationType="slide" onRequestClose={()=>setDesenhar(false)}>
      <SafeAreaView style={s.safe}>
        <View style={s.header}><Pressable style={s.icon} onPress={()=>setDesenhar(false)}><Ionicons name="close" size={25} color="#1E293B"/></Pressable><Text style={s.title}>Desenhe sua assinatura</Text></View>
        <View style={{flex:1,margin:12,borderWidth:1,borderColor:'#CBD5E1',borderRadius:14,overflow:'hidden'}}><SignatureScreen ref={canvas} onOK={receberAssinatura} onEmpty={()=>Alert.alert('Assinatura','Desenhe sua assinatura.')} autoClear={false} trimWhitespace backgroundColor="rgba(0,0,0,0)" penColor="#111827" webStyle=".m-signature-pad{box-shadow:none;border:none}.m-signature-pad--footer{display:none;margin:0}.m-signature-pad--body{border:none;bottom:0}" /></View>
        <View style={s.row}><Pressable style={[s.button,{flex:1}]} onPress={()=>canvas.current?.clearSignature()}><Text style={s.text}>Limpar</Text></Pressable><Pressable style={[s.primary,{flex:1,margin:0}]} onPress={()=>canvas.current?.readSignature()}><Text style={s.white}>Usar assinatura</Text></Pressable></View>
      </SafeAreaView>
    </Modal>
  </SafeAreaView>;
}
const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:'#FFFFFF'},header:{flexDirection:'row',alignItems:'center',padding:10,gap:10,borderBottomWidth:1,borderBottomColor:'#E2E8F0'},title:{flex:1,fontFamily:'Poppins_600SemiBold',fontSize:16,color:'#1E293B'},icon:{width:42,height:42,borderRadius:14,backgroundColor:'#F8FAFC',alignItems:'center',justifyContent:'center'},button:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,padding:12,marginHorizontal:10,marginVertical:5,borderRadius:14,backgroundColor:'#F1F5F9'},text:{fontFamily:'Poppins_500Medium',fontSize:12,color:'#334155'},preview:{flex:1,backgroundColor:'#E2E8F0',alignItems:'center',justifyContent:'center',margin:10,overflow:'hidden',borderRadius:12},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:10,gap:4},primary:{backgroundColor:'#DC2626',borderRadius:14,padding:14,alignItems:'center',margin:10},white:{color:'#FFFFFF',fontFamily:'Poppins_600SemiBold',fontSize:14},hint:{textAlign:'center',fontFamily:'Poppins_400Regular',fontSize:11,color:'#64748B',marginTop:4}
});
