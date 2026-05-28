import { MessageSquareText } from "lucide-react";

export default function CommunicationsPage({ communicationHistory = [] }) {
  return (
    <section className="os-page">
      <div className="os-page-header">
        <div>
          <span className="tiny-label">Communications</span>
          <h1>Patient notifications</h1>
          <p>SMS, email, sent notifications, templates, and delivery status for clinic communication.</p>
        </div>
        <div className="profile-avatar">
          <MessageSquareText size={28} />
        </div>
      </div>

      <div className="analytics-grid">
        {[
          ["Sent notifications", communicationHistory.filter((item) => item.status === "Delivered" || item.status === "Sent").length],
          ["Pending delivery", communicationHistory.filter((item) => item.status === "Pending" || item.status === "Queued").length],
          ["Acknowledged", communicationHistory.filter((item) => item.acknowledged).length],
          ["Templates", 3],
        ].map(([label, value]) => (
          <article key={label} className="stat-card analytics-card">
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </div>

      <div className="os-card">
        <h2>Delivery status</h2>
        <div className="os-table">
          <div className="os-table-head">
            <span>Time</span><span>Type</span><span>Status</span><span>Acknowledged</span><span>Message</span><span>Channel</span><span>Action</span>
          </div>
          {communicationHistory.length ? communicationHistory.map((item) => (
            <div key={item.id} className="os-table-row">
              <span>{item.sentAt}</span>
              <span>{item.type}</span>
              <span>{item.status}</span>
              <span>{item.acknowledged ? "Yes" : "No"}</span>
              <span>{item.message}</span>
              <span>{item.type === "SMS" ? "SMS" : "WhatsApp"}</span>
              <span>Review</span>
            </div>
          )) : <div className="empty-waiting-room">No notification history yet.</div>}
        </div>
      </div>

      <div className="os-card">
        <h2>Templates</h2>
        <div className="type-grid">
          {["Running on time", "Delay update", "Emergency call-out"].map((template) => (
            <article key={template}>
              <strong>{template}</strong>
              <span>Reusable patient communication template.</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
