import React from 'react';
import { CartItem } from '../types';
import { QRCodeSVG } from 'qrcode.react'; // Adicionado: Geração local e segura do QR Code

interface CartDrawerProps {
  isBagOpen: boolean;
  setIsBagOpen: (val: boolean) => void;
  cart: CartItem[];
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
  clearCart: () => void;
  handleAddToCart: (item: MenuItem | CartItem) => void;
  handleRemoveOne: (id: string) => void;
  
  // Checkout
  customerName: string;
  setCustomerName: (val: string) => void;
  customerPhone: string;
  setCustomerPhone: (val: string) => void;
  customerCpf: string;
  setCustomerCpf: (val: string) => void;
  formErrors: { [key: string]: boolean };
  
  // Endereço
  deliveryType: 'entrega' | 'retirada';
  setDeliveryType: (val: 'entrega' | 'retirada') => void;
  cep: string;
  setCep: (val: string) => void;
  handleCepBlur: (val: string) => void;
  city: string;
  setCity: (val: string) => void;
  street: string;
  setStreet: (val: string) => void;
  number: string;
  setNumber: (val: string) => void;
  neighborhood: string;
  setNeighborhood: (val: string) => void;
  handleCalculateFreight: () => void;
  isCalculatingFreight: boolean;
  calculatedKm: number | null;
  
  // Pagamento
  paymentLocation: 'site' | 'entrega';
  setPaymentLocation: (val: 'site' | 'entrega') => void;
  paymentMethod: 'PIX' | 'Cartão' | 'Dinheiro';
  setPaymentMethod: (val: 'PIX' | 'Cartão' | 'Dinheiro') => void;
  paymentTypeConfig: 'pix_direto' | 'mercadopago';
  
  // Pix Mercado Pago
  mpQrCodeData: { qr_code: string; qr_code_base64: string } | null;
  isGeneratingMpPix: boolean;
  handleGenerateMpPix: () => void;
  isCheckingPayment: boolean;
  handleVerifyMpPayment: () => void;
  
  // Pix Direto
  showPixQR: boolean;
  setShowPixQR: (val: boolean) => void;
  storePixKey: string;
  
  // Totais e Ação Final
  cartSubtotal: number;
  currentDeliveryFee: number;
  finalTotal: number;
  handleCheckoutProcess: () => void;
  isProcessingCheckout: boolean;
  storeIsOpen: boolean;
}

export function CartDrawer(props: CartDrawerProps) {
  if (!props.isBagOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-end justify-center backdrop-blur-md animate-fadeIn" onClick={() => props.setIsBagOpen(false)}>
      <div className="bg-slate-50 w-full max-w-lg rounded-t-[2.5rem] h-[92vh] flex flex-col shadow-2xl overflow-hidden border-t border-slate-200" onClick={e => e.stopPropagation()}>
        
        {/* Header da Sacola */}
        <div className="p-5 border-b border-slate-200/80 bg-white flex justify-between items-center z-10 shrink-0">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-black text-slate-950">Sua Sacola</h3>
            <button onClick={props.clearCart} className="text-[10px] font-black uppercase tracking-widest text-slate-500 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 px-3 py-1.5 rounded-xl transition-all active:scale-95">Esvaziar</button>
          </div>
          <button onClick={() => props.setIsBagOpen(false)} className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold hover:bg-slate-200">✕</button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-5 space-y-6 pb-12">
          
          {/* Itens Selecionados */}
          <section className="bg-white p-6 rounded-[2rem] border border-slate-200/60 shadow-sm space-y-4">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">🛍️ Itens Selecionados</h4>
            <div className="space-y-4">
              {props.cart.map(item => (
                <div key={item.id} className="border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                  <div className="flex justify-between items-start mb-2.5">
                    <div className="flex-1 pr-3">
                      <h5 className="font-black text-sm text-slate-900 leading-snug">{item.name}</h5>
                      <p className="text-xs font-black text-emerald-700 mt-1">R$ {(item.price * item.quantity).toFixed(2).replace('.', ',')}</p>
                    </div>
                    <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-2xl border border-slate-200/80 shrink-0 shadow-2xs">
                      <button onClick={() => props.handleRemoveOne(item.id)} className="w-7 h-7 flex text-slate-600 font-black text-sm justify-center items-center hover:bg-white rounded-xl transition-colors shadow-2xs">-</button>
                      <span className="text-xs font-black w-6 text-center text-slate-900">{item.quantity}</span>
                      <button onClick={() => props.handleAddToCart(item)} className="w-7 h-7 flex text-rose-600 font-black text-sm justify-center items-center hover:bg-white rounded-xl transition-colors shadow-2xs">+</button>
                    </div>
                  </div>
                  <input type="text" placeholder="Alguma observação? (Ex: Sem cebola)" value={item.observation || ''} onChange={e => props.setCart(prev => prev.map(c => c.id === item.id ? { ...c, observation: e.target.value } : c))} className="w-full p-3 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs font-medium text-slate-700 outline-none focus:border-rose-500 focus:bg-white transition-all shadow-2xs" />
                </div>
              ))}
            </div>
          </section>

          {/* Dados Pessoais e Forma de Entrega */}
          <section className="bg-white p-6 rounded-[2rem] border border-slate-200/60 shadow-sm space-y-4">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">🛵 Forma de Entrega</h4>
            
            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-200/80">
              <button onClick={() => props.setDeliveryType('entrega')} className={`py-3 rounded-xl font-black text-xs transition-all ${props.deliveryType === 'entrega' ? 'bg-white border border-slate-200 shadow-sm text-rose-700' : 'text-slate-500 hover:text-slate-900'}`}>Delivery</button>
              <button onClick={() => props.setDeliveryType('retirada')} className={`py-3 rounded-xl font-black text-xs transition-all ${props.deliveryType === 'retirada' ? 'bg-white border border-slate-200 shadow-sm text-rose-700' : 'text-slate-500 hover:text-slate-900'}`}>Retirar na Loja</button>
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-1 ml-1">Nome Completo *</label>
                <input type="text" value={props.customerName} onChange={e => props.setCustomerName(e.target.value)} className={`w-full p-3.5 bg-slate-50 border rounded-2xl text-xs font-bold text-slate-900 outline-none focus:bg-white transition-all shadow-2xs ${props.formErrors.customerName ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-slate-200/80 focus:border-rose-500'}`} />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-1 ml-1">Telefone / WhatsApp *</label>
                <input type="tel" value={props.customerPhone} onChange={e => props.setCustomerPhone(e.target.value)} className={`w-full p-3.5 bg-slate-50 border rounded-2xl text-xs font-bold text-slate-900 outline-none focus:bg-white transition-all shadow-2xs ${props.formErrors.customerPhone ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-slate-200/80 focus:border-rose-500'}`} />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-1 ml-1">CPF (Opcional)</label>
                <input type="text" value={props.customerCpf} onChange={e => props.setCustomerCpf(e.target.value)} maxLength={14} className="w-full p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs font-bold text-slate-900 outline-none focus:border-rose-500 focus:bg-white transition-all shadow-2xs" />
              </div>
            </div>

            {props.deliveryType === 'entrega' && (
              <div className="space-y-3 pt-3 border-t border-slate-100 animate-fadeIn">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-1 ml-1">CEP</label>
                    <input type="text" value={props.cep} onChange={e => props.setCep(e.target.value)} onBlur={e => props.handleCepBlur(e.target.value)} maxLength={8} className="w-full p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs font-bold text-slate-900 outline-none focus:border-rose-500 focus:bg-white shadow-2xs transition-all" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-1 ml-1">Cidade *</label>
                    <input type="text" value={props.city} onChange={e => props.setCity(e.target.value)} className={`w-full p-3.5 bg-slate-50 border rounded-2xl text-xs font-bold text-slate-900 outline-none focus:bg-white shadow-2xs transition-all ${props.formErrors.city ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-slate-200/80 focus:border-rose-500'}`} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-1 ml-1">Rua / Avenida *</label>
                    <input type="text" value={props.street} onChange={e => props.setStreet(e.target.value)} className={`w-full p-3.5 bg-slate-50 border rounded-2xl text-xs font-bold text-slate-900 outline-none focus:bg-white shadow-2xs transition-all ${props.formErrors.street ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-slate-200/80 focus:border-rose-500'}`} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-1 ml-1">Nº</label>
                    <input type="text" value={props.number} onChange={e => props.setNumber(e.target.value)} className="w-full p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs font-bold text-slate-900 outline-none focus:border-rose-500 focus:bg-white shadow-2xs transition-all" />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-1 ml-1">Bairro</label>
                  <input type="text" value={props.neighborhood} onChange={e => props.setNeighborhood(e.target.value)} className="w-full p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs font-bold text-slate-900 outline-none focus:border-rose-500 focus:bg-white shadow-2xs transition-all" />
                </div>
                
                <button type="button" onClick={props.handleCalculateFreight} className="w-full bg-slate-900 hover:bg-slate-800 text-white font-black py-3.5 rounded-2xl text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 mt-2">
                  {props.isCalculatingFreight ? <span className="animate-pulse">Calculando distância...</span> : <><span>📍</span> Recalcular Taxa de Entrega</>}
                </button>
              </div>
            )}
          </section>

          {/* Pagamento */}
          <section className="bg-white p-6 rounded-[2rem] border border-slate-200/60 shadow-sm space-y-4">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">💳 Pagamento</h4>
            
            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-200/80">
              <button onClick={() => { props.setPaymentLocation('site'); props.setPaymentMethod('PIX'); props.setShowPixQR(false); }} className={`py-3 rounded-xl font-black text-xs transition-all ${props.paymentLocation === 'site' ? 'bg-white border border-slate-200 shadow-sm text-rose-700' : 'text-slate-500 hover:text-slate-900'}`}>Pagar Online</button>
              <button onClick={() => { props.setPaymentLocation('entrega'); props.setShowPixQR(false); }} className={`py-3 rounded-xl font-black text-xs transition-all ${props.paymentLocation === 'entrega' ? 'bg-white border border-slate-200 shadow-sm text-rose-700' : 'text-slate-500 hover:text-slate-900'}`}>{props.deliveryType === 'retirada' ? 'Pagar na Loja' : 'Pagar na Entrega'}</button>
            </div>

            <div className="pt-2">
              <div className="grid grid-cols-3 gap-2">
                {(props.paymentLocation === 'site' ? ['PIX', 'Cartão'] : ['PIX', 'Cartão', 'Dinheiro']).map(method => (
                  <button key={method} onClick={() => { props.setPaymentMethod(method as any); props.setShowPixQR(false); }} className={`py-3 rounded-2xl border font-black text-xs transition-all shadow-2xs ${props.paymentMethod === method ? 'border-rose-600 bg-rose-50 text-rose-700 shadow-rose-600/10' : 'border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50'}`}>{method}</button>
                ))}
              </div>
            </div>

            {props.paymentLocation === 'site' && props.paymentMethod === 'PIX' && (
              <div className="mt-2 pt-3 border-t border-slate-100">
                {props.paymentTypeConfig === 'mercadopago' ? (
                  <div className="w-full">
                    {!props.mpQrCodeData ? (
                      <button type="button" onClick={props.handleGenerateMpPix} disabled={props.isGeneratingMpPix || props.isProcessingCheckout} className="w-full bg-[#009EE3] hover:bg-[#0089C7] text-white font-black py-4 rounded-2xl text-xs shadow-lg shadow-[#009EE3]/25 transition-all flex items-center justify-center gap-2 active:scale-95">
                        {props.isGeneratingMpPix || props.isProcessingCheckout ? "Gerando PIX Seguro..." : "Gerar PIX via Mercado Pago"}
                      </button>
                    ) : (
                      <div className="w-full p-5 bg-slate-50 rounded-3xl flex flex-col items-center border border-slate-200/80 space-y-4">
                        <p className="font-black text-slate-900 text-xs uppercase tracking-wider">Escaneie ou copie o código Pix:</p>
                        {props.mpQrCodeData.qr_code_base64 && <img src={`data:image/jpeg;base64,${props.mpQrCodeData.qr_code_base64}`} alt="QR Code" className="w-44 h-44 rounded-3xl shadow-sm bg-white p-3 border border-slate-200" />}
                        <div className="bg-white px-4 py-3 border border-slate-200 rounded-2xl font-mono text-[10px] font-bold text-slate-700 w-full text-center break-all select-all shadow-inner">{props.mpQrCodeData.qr_code}</div>
                        <button type="button" onClick={props.handleVerifyMpPayment} disabled={props.isCheckingPayment} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-2xl text-xs shadow-md shadow-emerald-600/20 transition-all active:scale-95">
                          {props.isCheckingPayment ? "Verificando..." : "Já Paguei! Confirmar Pagamento"}
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="w-full">
                    {!props.showPixQR ? (
                      <button type="button" onClick={() => props.setShowPixQR(true)} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-2xl text-xs shadow-lg shadow-emerald-600/20 transition-all active:scale-95">
                        Exibir Chave Pix da Loja
                      </button>
                    ) : (
                      <div className="w-full p-5 bg-slate-50 rounded-3xl flex flex-col items-center border border-slate-200/80">
                        <p className="font-black text-slate-900 mb-3 text-xs uppercase tracking-wider">Chave Pix Direta:</p>
                        
                        {/* Alteração: QRCodeSVG gera o código sem enviar dados para APIs de terceiros */}
                        <QRCodeSVG 
                          value={props.storePixKey} 
                          size={176} 
                          className="w-44 h-44 rounded-3xl shadow-sm mb-3 bg-white p-3 border border-slate-200" 
                        />
                        
                        <div className="bg-white px-4 py-3 border border-slate-200 rounded-2xl font-mono text-[11px] font-bold text-slate-800 w-full text-center select-all">{props.storePixKey}</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Footer com Totais e Botão de Ação */}
        <div className="bg-white border-t border-slate-200/80 shadow-[0_-10px_30px_rgba(0,0,0,0.05)] p-5 shrink-0 z-20 space-y-4">
          <div className="space-y-1.5 text-xs font-bold text-slate-600">
            <div className="flex justify-between"><span>Subtotal dos itens</span><span>R$ {props.cartSubtotal.toFixed(2).replace('.', ',')}</span></div>
            <div className="flex justify-between text-slate-500">
              <span>{props.deliveryType === 'retirada' ? 'Taxa de Retirada' : 'Taxa de Entrega'} {props.deliveryType === 'entrega' && props.calculatedKm !== null ? `(${props.calculatedKm} km)` : ''}</span>
              <span>{props.currentDeliveryFee === 0 ? 'Grátis' : `R$ ${props.currentDeliveryFee.toFixed(2).replace('.', ',')}`}</span>
            </div>
            <div className="flex justify-between font-black text-base sm:text-lg text-slate-950 pt-2 border-t border-slate-100">
              <span>Total Geral</span><span className="text-rose-600">R$ {props.finalTotal.toFixed(2).replace('.', ',')}</span>
            </div>
          </div>
          
          <button 
            onClick={props.handleCheckoutProcess} 
            disabled={props.isProcessingCheckout || !props.storeIsOpen}
            className={`w-full text-white font-black py-4.5 rounded-2xl shadow-xl transition-all outline-none text-sm tracking-wide ${!props.storeIsOpen ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none' : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/30 active:scale-[0.98]'}`}
          >
            {props.storeIsOpen ? (
              props.isProcessingCheckout ? "Finalizando Compra Segura..." :
              props.paymentLocation === 'site' && props.paymentMethod === 'PIX'
                ? (props.paymentTypeConfig === 'mercadopago'
                    ? (!props.mpQrCodeData ? "Gerar Pix para Pagar" : "Aguardando Pagamento...")
                    : (!props.showPixQR ? "Ver Chave Pix" : "Finalizar Pedido"))
                : "Confirmar e Enviar Pedido"
            ) : "Loja Fechada no Momento"}
          </button>
        </div>
      </div>
    </div>
  );
}