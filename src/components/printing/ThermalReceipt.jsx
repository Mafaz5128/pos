import React from 'react';

const ThermalReceipt = React.forwardRef(({ saleData, cart, totalAmount, subtotal, itemDiscount, billDiscount, totalTax, settings }, ref) => {
    const currency = settings.currency || 'Rs';
    const shopName = settings.shopName || 'My Store';
    const shopAddress = settings.shopAddress || '';
    const shopPhone = settings.shopPhone || '';
    const shopLogo = settings.shopLogo || '';
    const billFooter = settings.billFooter || 'Thank you for your visit!';

    const formatDate = (date) => new Date(date).toLocaleString();

    const logoUrl = shopLogo && (shopLogo.startsWith('http') ? shopLogo : `http://localhost:5000${shopLogo}`);

    return (
        <div ref={ref} className="thermal-receipt w-[80mm] p-4 bg-white !bg-white text-black font-mono text-[11px] leading-tight mx-auto">
            <style dangerouslySetInnerHTML={{
                __html: `
        @media print {
          @page { margin: 0; size: 80mm auto; }
          body { margin: 0; padding: 0; }
          .thermal-receipt { width: 80mm; padding: 10mm; }
        }
      `}} />

            <div className="text-center mb-4 border-b border-dashed pb-2">
                {logoUrl && (
                    <div className="mb-2 flex justify-center">
                        <img src={logoUrl} alt="Logo" className="w-20 h-20 object-contain grayscale" />
                    </div>
                )}
                <h1 className="text-base font-bold uppercase">{shopName}</h1>
                {shopAddress && <p className="text-[10px]">{shopAddress}</p>}
                {shopPhone && <p className="text-[10px]">Tel: {shopPhone}</p>}
            </div>

            <div className="mb-4 text-[10px]">
                <div className="flex justify-between">
                    <span>INV: {saleData.invoice_number}</span>
                    <span>{formatDate(saleData.date || new Date())}</span>
                </div>
                <div>CASHIER: {saleData.cashier || 'Admin'}</div>
            </div>

            <table className="w-full mb-4 border-b border-dashed pb-2 text-[10px]">
                <thead>
                    <tr className="border-b border-dashed">
                        <th className="text-left py-1">ITEM</th>
                        <th className="text-right py-1">QTY</th>
                        <th className="text-right py-1">TOTAL</th>
                    </tr>
                </thead>
                <tbody>
                    {cart.map((item, index) => (
                        <tr key={index}>
                            <td className="py-1">
                                <div>{item.item_name}</div>
                                <div className="text-[8px]">{parseFloat(item.unit_price).toFixed(2)}</div>
                            </td>
                            <td className="text-right py-1">x{item.quantity}</td>
                            <td className="text-right py-1">{(item.unit_price * item.quantity).toFixed(2)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div className="space-y-1 text-[11px] text-black">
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
                {totalTax > 0 && (
                    <div className="flex justify-between">
                        <span>Tax</span>
                        <span>{currency} {totalTax.toFixed(2)}</span>
                    </div>
                )}
                <div className="flex justify-between font-bold text-base border-t border-black border-dashed pt-2 mt-2">
                    <span>TOTAL</span>
                    <span>{currency} {totalAmount.toFixed(2)}</span>
                </div>
            </div>

            <div className="mt-6 text-center border-t border-black border-dashed pt-4 text-black">
                <p className="text-[10px]">{billFooter}</p>
                <div className="mt-2 text-[8px]">
                    Generated on {new Date().toLocaleString()}
                </div>
            </div>
        </div>
    );
});

export default ThermalReceipt;
