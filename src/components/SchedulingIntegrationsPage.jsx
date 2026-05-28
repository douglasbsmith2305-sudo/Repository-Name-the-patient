import { CalendarSync, CheckCircle2, CloudUpload, FileSpreadsheet, RefreshCw, Settings2 } from "lucide-react";
import {
  csvMappingColumns,
  doctorCalendarOptions,
  getMockSourceAppointments,
  importReviewRows,
} from "../integrationMocks";

function IntegrationCard({ title, description, status, children }) {
  return (
    <article className="integration-card">
      <div className="integration-card-header">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <span className={`integration-status ${status?.toLowerCase().replaceAll(" ", "-")}`}>{status}</span>
      </div>
      {children}
    </article>
  );
}

export default function SchedulingIntegrationsPage({
  integrationState,
  onUpdateIntegration,
  onImportAppointments,
  appointments,
}) {
  const syncSource = async (source) => {
    const imported = await onImportAppointments(source, getMockSourceAppointments(source));
    await onUpdateIntegration(source, {
      connected: true,
      lastSyncTime: new Date().toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" }),
      importedCount: imported.imported.length,
      health: imported.duplicates.length ? "Duplicates skipped" : "Healthy",
    });
  };

  const validRows = importReviewRows.filter((row) => row.status === "Valid").length;
  const duplicateRows = importReviewRows.filter((row) => row.status.includes("Duplicate")).length;
  const issueRows = importReviewRows.length - validRows - duplicateRows;

  return (
    <section className="os-page">
      <div className="os-page-header">
        <div>
          <span className="tiny-label">Scheduling integrations</span>
          <h1>Bring your existing schedule into The Patient automatically.</h1>
          <p>
            Mock synchronization workflows for appointment imports only. Future-ready for Google Calendar API,
            Microsoft Graph, scheduled sync jobs, and booking-system connectors.
          </p>
        </div>
        <div className="profile-avatar">
          <CalendarSync size={28} />
        </div>
      </div>

      <section className="sync-status-center">
        {[
          ["Google", integrationState.google.connected ? "Connected" : "Not connected", integrationState.google.health, integrationState.google.lastSyncTime],
          ["Outlook", integrationState.outlook.connected ? "Connected" : "Not connected", integrationState.outlook.health, integrationState.outlook.lastSyncTime],
          ["CSV", integrationState.csv.autoImport ? "Auto import on" : "Manual review", integrationState.csv.health, integrationState.csv.lastImportTime],
        ].map(([name, status, health, time]) => (
          <article key={name}>
            <strong>{name}</strong>
            <span>{status}</span>
            <p>{health} · Last sync {time}</p>
          </article>
        ))}
      </section>

      <div className="integrations-grid">
        <IntegrationCard
          title="Google Calendar"
          description="Sync today's appointments from selected doctor calendars."
          status={integrationState.google.connected ? "Connected" : "Not connected"}
        >
          <div className="integration-actions">
            <button className="primary-button" onClick={() => onUpdateIntegration("google", { connected: true, health: "Connected" })}>
              <CheckCircle2 size={17} />
              Connect Google Calendar
            </button>
            <label>
              Doctor calendar
              <select
                value={integrationState.google.selectedCalendar}
                onChange={(event) => onUpdateIntegration("google", { selectedCalendar: event.target.value })}
              >
                {doctorCalendarOptions.google.map((calendar) => (
                  <option key={calendar.id} value={calendar.id}>{calendar.label}</option>
                ))}
              </select>
            </label>
            <label className="toggle-row">
              <input
                type="checkbox"
                checked={integrationState.google.autoSync}
                onChange={(event) => onUpdateIntegration("google", { autoSync: event.target.checked })}
              />
              Auto-sync today's appointments
            </label>
            <button className="secondary-button" onClick={() => syncSource("google")}>
              <RefreshCw size={17} />
              Sync today's appointments
            </button>
          </div>
        </IntegrationCard>

        <IntegrationCard
          title="Microsoft Outlook"
          description="Import appointments from Outlook calendars using mock Microsoft Graph flow."
          status={integrationState.outlook.connected ? "Connected" : "Not connected"}
        >
          <div className="integration-actions">
            <button className="primary-button" onClick={() => onUpdateIntegration("outlook", { connected: true, health: "Connected" })}>
              <CheckCircle2 size={17} />
              Connect Outlook account
            </button>
            <label>
              Calendar
              <select
                value={integrationState.outlook.selectedCalendar}
                onChange={(event) => onUpdateIntegration("outlook", { selectedCalendar: event.target.value })}
              >
                {doctorCalendarOptions.outlook.map((calendar) => (
                  <option key={calendar.id} value={calendar.id}>{calendar.label}</option>
                ))}
              </select>
            </label>
            <label className="toggle-row">
              <input
                type="checkbox"
                checked={integrationState.outlook.autoSync}
                onChange={(event) => onUpdateIntegration("outlook", { autoSync: event.target.checked })}
              />
              Enable Outlook sync
            </label>
            <button className="secondary-button" onClick={() => syncSource("outlook")}>
              <RefreshCw size={17} />
              Import today's appointments
            </button>
          </div>
        </IntegrationCard>
      </div>

      <div className="integration-card wide">
        <div className="integration-card-header">
          <div>
            <h2>Automatic Daily CSV Import</h2>
            <p>Upload appointment CSV templates, save mappings, review issues, and import every morning.</p>
          </div>
          <span className="integration-status needs-review">{integrationState.csv.health}</span>
        </div>

        <div className="csv-workflow-grid">
          <section>
            <h3><CloudUpload size={17} /> Import workflow</h3>
            <button className="secondary-button" onClick={() => onUpdateIntegration("csv", { templateUploaded: true, health: "Template ready" })}>
              <FileSpreadsheet size={17} />
              Upload appointment CSV template
            </button>
            <label className="toggle-row">
              <input
                type="checkbox"
                checked={integrationState.csv.autoImport}
                onChange={(event) => onUpdateIntegration("csv", { autoImport: event.target.checked })}
              />
              Auto Import Every Morning
            </label>
            <dl className="integration-facts">
              <div><dt>Last import</dt><dd>{integrationState.csv.lastImportTime}</dd></div>
              <div><dt>Imported</dt><dd>{integrationState.csv.importedCount}</dd></div>
              <div><dt>Errors</dt><dd>{integrationState.csv.errors}</dd></div>
              <div><dt>Duplicates</dt><dd>{integrationState.csv.duplicates}</dd></div>
              <div><dt>Duplicate handling</dt><dd>{integrationState.csv.duplicateHandling}</dd></div>
            </dl>
            <button
              className="primary-button"
              onClick={async () => {
                const imported = await onImportAppointments("csv", getMockSourceAppointments("csv"));
                await onUpdateIntegration("csv", {
                  lastImportTime: new Date().toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" }),
                  importedCount: imported.imported.length,
                  duplicates: imported.duplicates.length,
                  errors: issueRows,
                  health: imported.duplicates.length || issueRows ? "Imported with review" : "Healthy",
                });
              }}
            >
              <RefreshCw size={17} />
              Import valid reviewed rows
            </button>
          </section>

          <section>
            <h3><Settings2 size={17} /> CSV column mapping</h3>
            <div className="mapping-grid">
              {Object.entries(integrationState.csv.mapping).map(([field, column]) => (
                <label key={field}>
                  {field.replace(/([A-Z])/g, " $1")}
                  <select
                    value={column}
                    onChange={(event) =>
                      onUpdateIntegration("csv", {
                        mapping: { ...integrationState.csv.mapping, [field]: event.target.value },
                      })
                    }
                  >
                    {csvMappingColumns.map((option) => <option key={option}>{option}</option>)}
                  </select>
                </label>
              ))}
            </div>
            <button className="secondary-button" onClick={() => onUpdateIntegration("csv", { mappingSaved: true, health: "Mapping saved" })}>
              Save import mapping
            </button>
          </section>
        </div>

        <section className="import-review">
          <div className="review-summary">
            <span>{validRows} valid rows</span>
            <span>{duplicateRows} duplicates</span>
            <span>{issueRows} formatting/missing-field issues</span>
            <span>{appointments.length} appointments currently in The Patient</span>
          </div>
          <div className="os-table compact-review">
            <div className="os-table-head">
              <span>Patient</span><span>Phone</span><span>ID</span><span>Time</span><span>Doctor</span><span>Type</span><span>Review</span>
            </div>
            {importReviewRows.map((row) => (
              <div key={row.id} className={`os-table-row ${row.status === "Valid" ? "valid" : row.status.includes("Duplicate") ? "duplicate" : "issue"}`}>
                <span>{row.patientName}</span><span>{row.phone || "Missing"}</span><span>{row.idNumber}</span><span>{row.appointmentTime}</span><span>{row.doctor}</span><span>{row.appointmentType}</span><span>{row.status}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}
