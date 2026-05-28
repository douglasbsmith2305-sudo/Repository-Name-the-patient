import { FileUp, X } from "lucide-react";

export default function CSVImportModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <section className="modal-card small-modal">
        <div className="modal-header">
          <div className="panel-heading compact-heading">
            <div className="panel-icon">
              <FileUp size={20} />
            </div>
            <div>
              <span>Patient Import</span>
              <strong>Import Patient CSV</strong>
            </div>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close import modal">
            <X size={18} />
          </button>
        </div>
        <p className="modal-copy">
          CSV patient import will allow clinics to upload their existing patient database.
        </p>
        <div className="modal-actions">
          <button className="primary-button" onClick={onClose}>
            Got it
          </button>
        </div>
      </section>
    </div>
  );
}
