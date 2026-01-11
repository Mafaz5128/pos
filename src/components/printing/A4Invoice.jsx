import React from 'react';

const A4Invoice = React.forwardRef(({ saleData, cart, totalAmount, subtotal, itemDiscount, billDiscount, totalTax, settings }, ref) => {
    const currency = settings.currency || 'Rs';
    const shopName = settings.shopName || 'My Store';
    const shopAddress = settings.shopAddress || '';
    const shopPhone = settings.shopPhone || '';
    const shopEmail = settings.shopEmail || '';
    const shopLogo = settings.shopLogo || '';
    const billFooter = settings.billFooter || 'Thank you for your business!';

    const formatDate = (date) => new Date(date).toLocaleDateString();

    const logoUrl = shopLogo && (shopLogo.startsWith('http') ? shopLogo : `http://localhost:5000${shopLogo}`);

    return (
        <div ref={ref} className="a4-invoice p-12 bg-white !bg-white text-black font-sans min-h-[297mm] w-[210mm] mx-auto box-border text-[13px]">
            <style dangerouslySetInnerHTML={{
                __html: `
        @media print {
          @page { margin: 0; size: A4; }
          body { margin: 0; padding: 0; }
          .a4-invoice { width: 210mm; min-height: 297mm; padding: 20mm; }
        }
      `}} />

            <div className="flex justify-between items-start mb-12 border-b-2 border-black pb-8">
                <div className="flex items-start gap-6">
                    {logoUrl && (
                        <div className="w-24 h-24 flex-shrink-0">
                            <img src={logoUrl} alt="Logo" className="w-full h-full object-contain grayscale" />
                        </div>
                    )}
                    <div>
                        <h1 className="text-4xl font-extrabold text-black mb-2">{shopName}</h1>
                        <div className="text-black space-y-1 text-sm">
                            {shopAddress && <p>{shopAddress}</p>}
                            {shopPhone && <p>Phone: {shopPhone}</p>}
                            {shopEmail && <p>Email: {shopEmail}</p>}
                        </div>
                    </div>
                </div>
                <div className="text-right">
                    <h2 className="text-5xl font-black text-black/10 uppercase tracking-widest mb-4">Invoice</h2>
                    <div className="space-y-1 text-black">
                        <p><span className="font-bold">No:</span> {saleData.invoice_number}</p>
                        <p><span className="font-bold">Date:</span> {formatDate(saleData.date || new Date())}</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-12 mb-12">
                <div>
                    <h3 className="text-sm font-bold text-black/40 uppercase tracking-wider mb-4">Bill To</h3>
                    <div className="text-xl font-bold text-black mb-1">Walk-in Customer</div>
                    <p className="text-black/60">General Sales</p>
                </div>
                <div className="bg-white border-2 border-black p-6 rounded-2xl">
                    <h3 className="text-sm font-bold text-black/40 uppercase tracking-wider mb-2">Payment Info</h3>
                    <div className="flex justify-between text-sm py-1">
                        <span className="text-black/60">Method</span>
                        <span className="font-bold uppercase text-black">{saleData.payment_method || 'Cash'}</span>
                    </div>
                    <div className="flex justify-between text-sm py-1">
                        <span className="text-black/60">Status</span>
                        <span className="font-bold text-black uppercase">Paid</span>
                    </div>
                </div>
            </div>

            <table className="w-full mb-12 text-left">
                <thead>
                    <tr className="bg-black text-white">
                        <th className="p-4 rounded-l-xl">Description</th>
                        <th className="p-4 text-center">Qty</th>
                        <th className="p-4 text-right">Unit Price</th>
                        <th className="p-4 text-right rounded-r-xl">Amount</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                    {cart.map((item, index) => (
                        <tr key={index} className="group">
                            <td className="p-4">
                                <div className="font-bold text-black">{item.item_name}</div>
                                {item.item_code && <div className="text-xs text-black/40">SKU: {item.item_code}</div>}
                            </td>
                            <td className="p-4 text-center text-black">{item.quantity}</td>
                            <td className="p-4 text-right text-black">{currency} {parseFloat(item.unit_price).toFixed(2)}</td>
                            <td className="p-4 text-right font-bold text-black">
                                {currency} {(item.unit_price * item.quantity).toFixed(2)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div className="flex justify-end ml-auto">
                <div className="w-full max-w-xs space-y-3">
                    <div className="flex justify-between py-2 text-black">
                        <span>Subtotal</span>
                        <span className="font-medium">{currency} {subtotal.toFixed(2)}</span>
                    </div>
                    {(itemDiscount + billDiscount) > 0 && (
                        <div className="flex justify-between py-2 text-black font-bold border-t border-black/10">
                            <span>Total Discount</span>
                            <span className="font-medium">-{currency} {(itemDiscount + billDiscount).toFixed(2)}</span>
                        </div>
                    )}
                    {totalTax > 0 && (
                        <div className="flex justify-between py-2 text-black border-t border-black/10">
                            <span>Tax Rate</span>
                            <span className="font-medium">{currency} {totalTax.toFixed(2)}</span>
                        </div>
                    )}
                    <div className="flex justify-between py-4 bg-white border-2 border-black text-black px-6 rounded-2xl">
                        <span className="font-bold text-lg">Total</span>
                        <span className="font-bold text-2xl">{currency} {totalAmount.toFixed(2)}</span>
                    </div>
                </div>
            </div>

            <div className="mt-auto pt-12 border-t border-black/10 text-center text-black">
                <p className="italic mb-2">{billFooter}</p>
                <p className="text-[10px] opacity-40">Generated by OneCafe POS on {new Date().toLocaleString()}</p>
            </div>
        </div>
    );
});

export default A4Invoice;
