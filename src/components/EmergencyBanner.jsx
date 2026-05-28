import { AlertTriangle, RotateCcw } from "lucide-react";
import { doctors } from "../data";
import { formatTime } from "../flowLogic";

export default function EmergencyBanner({ event, onReturn }) {
  if (!event) return null;
  const doctor = doctors.find((item) => item.id === event.doctorId);

  return (
    <section className="emergency-banner">
      <div>
        <AlertTriangle size={20} />
        <p>
          <strong>{event.applyTo === "all" ? "All doctors" : doctor?.name} unavailable due to emergency call-out.</strong>
          Queue paused until approximately {formatTime(new Date(event.estimatedReturnTime))}.
        </p>
      </div>
      <button className="secondary-button" onClick={() => onReturn(event.id)}>
        <RotateCcw size={17} />
        Doctor Returned
      </button>
    </section>
  );
}
