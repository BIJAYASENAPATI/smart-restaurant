import { Download, Printer, Smartphone, UtensilsCrossed, X } from "lucide-react";

function QRCodeModal({ isOpen, qrData, onClose }) {
  if (!isOpen || !qrData) return null;

  const paddedNumber = String(qrData.tableNumber).padStart(2, "0");

  const handleDownload = () => {
    const link = document.createElement("a");
    link.href = qrData.qrCode;
    link.download = `restaurant-table-${qrData.tableNumber}.png`;
    link.click();
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #qr-poster, #qr-poster * {
            visibility: visible !important;
          }
          #qr-poster {
            position: fixed !important;
            left: 50% !important;
            top: 50% !important;
            transform: translate(-50%, -50%) !important;
            box-shadow: none !important;
          }
        }
      `}</style>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl w-full max-w-md p-6 space-y-5">
        <div className="flex items-center justify-between print:hidden">
          <h2 className="text-lg font-bold text-white">Table QR Code</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* Printable Poster */}
        <div
          id="qr-poster"
          className="bg-white rounded-2xl p-6 text-center space-y-4 shadow-md"
        >
          <div className="flex flex-col items-center">
            <UtensilsCrossed size={24} className="text-orange-600 mb-1" />
            <h3 className="text-xl font-bold text-gray-900">
              Smart Restaurant
            </h3>
            <p className="text-xs text-gray-500">
              Welcome! Scan to order your food.
            </p>
          </div>

          <div className="border-2 border-orange-500 rounded-2xl p-5 space-y-3">
            <p className="text-xs font-semibold tracking-wider uppercase text-gray-500">
              Table Number
            </p>

            <p className="text-4xl font-extrabold text-orange-600 leading-none">
              {paddedNumber}
            </p>

            <img
              src={qrData.qrCode}
              alt={`QR code for Table ${qrData.tableNumber}`}
              className="w-52 h-52 object-contain mx-auto"
            />

            <p className="text-sm font-semibold text-gray-900">
              Scan with your phone camera
            </p>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-xs text-gray-500">
            <Smartphone size={14} className="text-orange-600" />
            <span>Scan · Browse · Order · Enjoy</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 print:hidden">
          <button
            type="button"
            onClick={handleDownload}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white py-2.5 text-sm font-medium"
          >
            <Download size={16} />
            Download QR
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white py-2.5 text-sm font-medium"
          >
            <Printer size={16} />
            Print QR
          </button>
        </div>
      </div>
    </div>
  );
}

export default QRCodeModal;
