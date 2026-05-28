import { Lightbulb, Send, ShieldAlert, TrendingUp } from "lucide-react";

const icons = {
  healthy: TrendingUp,
  amber: Lightbulb,
  red: ShieldAlert,
};

export default function SmartRecommendations({ recommendations }) {
  return (
    <section className="smart-recommendations">
      <div className="recommendations-header">
        <div>
          <span className="tiny-label">Smart Recommendations</span>
          <strong>Actionable operational insights</strong>
        </div>
        <span className="recommendation-count">
          <Send size={14} />
          {recommendations.length} active
        </span>
      </div>

      <div className="recommendation-list">
        {recommendations.map((recommendation) => {
          const Icon = icons[recommendation.tone] || Lightbulb;

          return (
            <article key={recommendation.title} className={`recommendation-card urgency-${recommendation.tone}`}>
              <div className="recommendation-icon">
                <Icon size={17} />
              </div>
              <div>
                <strong>{recommendation.title}</strong>
                <p>{recommendation.action}</p>
                <span>{recommendation.detail}</span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
