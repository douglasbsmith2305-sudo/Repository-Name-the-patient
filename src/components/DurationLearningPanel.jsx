import { BrainCircuit } from "lucide-react";

export default function DurationLearningPanel({ trends }) {
  const visibleTrends = trends.length
    ? trends
    : [
        {
          appointmentType: "Learning pending",
          expectedDuration: 0,
          averageActualDuration: 0,
          averageOverrun: 0,
          status: "stable",
          count: 0,
        },
      ];

  return (
    <section className="duration-learning-panel">
      <div className="learning-header">
        <div>
          <span className="tiny-label">Consult Duration Learning</span>
          <strong>Doctor average duration trends</strong>
        </div>
        <span className="learning-chip">
          <BrainCircuit size={14} />
          Mock learning
        </span>
      </div>

      <div className="learning-grid">
        {visibleTrends.map((trend) => (
          <article key={trend.appointmentType} className={`learning-card ${trend.status}`}>
            <strong>{trend.appointmentType}</strong>
            {trend.count ? (
              <>
                <span>
                  Avg {trend.averageActualDuration} min vs {trend.expectedDuration} min expected
                </span>
                <em>{trend.averageOverrun > 0 ? `+${trend.averageOverrun} min over` : `${Math.abs(trend.averageOverrun)} min recovered`}</em>
              </>
            ) : (
              <>
                <span>Complete more consults to learn duration trends.</span>
                <em>Stable</em>
              </>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
