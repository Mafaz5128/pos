import React from 'react';

const A5Invoice = React.forwardRef(({ saleData, cart, totalAmount, subtotal, itemDiscount, billDiscount, totalTax, settings }, ref) => {
    const currency = settings.currency || 'Rs';
    const shopName = settings.shopName || 'My Store';
    const shopAddress = settings.shopAddress || '';
    const shopPhone = settings.shopPhone || '';
    const shopEmail = settings.shopEmail || '';
    const shopLogo = settings.shopLogo || '';
    const billFooter = settings.billFooter || 'Thank you!';

    const formatDate = (date) => new Date(date).toLocaleDateString();

    const logoUrl = shopLogo && (shopLogo.startsWith('http') ? shopLogo : `http://localhost:5000${shopLogo}`);

    return (
        <div ref={ref} className="a5-invoice p-8 bg-white !bg-white text-black font-sans h-[210mm] w-[148mm] mx-auto box-border flex flex-col text-[10px]">
            <style dangerouslySetInnerHTML={{
                __html: `
        @media print {
          @page { margin: 0; size: A5; }
          body { margin: 0; padding: 0; }
          .a5-invoice { width: 148mm; height: 210mm; padding: 10mm; }
        }
      `}} />

            <div className="flex justify-between items-start mb-8 border-b-2 border-black pb-4">
                <div className="flex items-start gap-3">
                    {logoUrl && (
                        <div className="w-12 h-12 flex-shrink-0">
                            <img src={logoUrl} alt="Logo" className="w-full h-full object-contain grayscale" />
                        </div>
                    )}
                    <div>
                        <h1 className="text-2xl font-extrabold text-black mb-1">{shopName}</h1>
                        <div className="text-[10px] text-black space-y-0.5">
                            {shopAddress && <p>{shopAddress}</p>}
                            <p>
                                {shopPhone && <span>Phone: {shopPhone}</span>}
                                {shopPhone && shopEmail && <span className="mx-1">|</span>}
                                {shopEmail && <span>Email: {shopEmail}</span>}
                            </p>
                        </div>
                    </div>
                </div>
                <div className="text-right">
                    <h2 className="text-2xl font-black text-black/10 uppercase tracking-widest mb-2">Invoice</h2>
                    <p className="text-[10px] font-bold text-black"># {saleData.invoice_number}</p>
                </div>
            </div>

            <div className="mb-6 flex justify-between text-[10px] text-black">
                <div>
                    <p className="font-bold opacity-40 uppercase text-[8px] mb-1">Customer</p>
                    <p className="font-bold">Walk-in Customer</p>
                </div>
                <div className="text-right">
                    <p className="font-bold opacity-40 uppercase text-[8px] mb-1">Date</p>
                    <p className="font-bold">{formatDate(saleData.date || new Date())}</p>
                </div>
            </div>

            <table className="w-full mb-6 text-[11px]">
                <thead>
                    <tr className="bg-white text-black border-y border-black font-bold">
                        <th className="py-2 px-1 text-left">Description</th>
                        <th className="py-2 px-1 text-center">Qty</th>
                        <th className="py-2 px-1 text-right">Price</th>
                        <th className="py-2 px-1 text-right">Total</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-black/5 text-black">
                    {cart.map((item, index) => (
                        <tr key={index}>
                            <td className="py-2 px-1 font-bold">{item.item_name}</td>
                            <td className="py-2 px-1 text-center">{item.quantity}</td>
                            <td className="py-2 px-1 text-right">{parseFloat(item.unit_price).toFixed(2)}</td>
                            <td className="py-2 px-1 text-right font-bold">{(item.unit_price * item.quantity).toFixed(2)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div className="flex justify-end">
                <div className="w-1/2 space-y-1 text-[11px] text-black">
                    <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span>{currency} {subtotal.toFixed(2)}</span>
                    </div>
                    {(itemDiscount + billDiscount) > 0 && (
                        <div className="flex justify-between font-bold italic">
                            <span>Discount</span>
                            <span>-{currency} {(itemDiscount + billDiscount).toFixed(2)}</span>
                        </div>
                    )}
                    <div className="flex justify-between font-bold text-lg border-t border-black pt-2 mt-2">
                        <span>TOTAL</span>
                        <span>{currency} {totalAmount.toFixed(2)}</span>
                    </div>
                </div>
            </div>

            <div className="mt-auto pt-8 text-center text-[9px] text-black italic font-bold">
                {billFooter}
            </div>
        </div>
    );
});

export default A5Invoice;
