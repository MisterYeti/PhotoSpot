import { useRef, useState } from 'react';
import { exportUserData, readBackupFile } from '../../data/backup';
import type { UserData } from '../../domain/userData';
import { useActions, useAllViews, useApp } from '../../store/hooks';
import { progress } from '../../store/selectors';
import { formatDay } from '../../ui/format';
import { Icon } from '../../ui/Icon';
import { KindBadge } from '../../ui/KindBadge';
import { StarRating } from '../../ui/StarRating';

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

export function SettingsView() {
  const views = useAllViews();
  const userData = useApp((s) => s.userData);
  const datasetDate = useApp((s) => s.datasetDate);
  const attribution = useApp((s) => s.attribution);
  const geoStatus = useApp((s) => s.geo.status);
  const { importUserData, showToast, select, retryGeolocation } = useActions();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<UserData | null>(null);
  const p = progress(views);

  const memories = views
    .filter((v) => v.state?.doneAt)
    .sort((a, b) => b.state!.doneAt!.localeCompare(a.state!.doneAt!));

  const onExport = async () => {
    try {
      const how = await exportUserData(userData);
      if (how === 'downloaded') showToast('Sauvegarde téléchargée');
    } catch (e) {
      // User closing the share sheet is not an error.
      if ((e as DOMException)?.name !== 'AbortError') showToast("⚠️ Export impossible");
    }
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      setPendingImport(await readBackupFile(file));
    } catch (e) {
      showToast(`⚠️ ${(e as Error).message}`);
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const confirmImport = (mode: 'merge' | 'replace') => {
    if (!pendingImport) return;
    importUserData(pendingImport, mode);
    setPendingImport(null);
    showToast(mode === 'merge' ? '💞 Listes fusionnées' : 'Données remplacées');
  };

  return (
    <div className="settings-view">
      <section className="card stats">
        <div>
          <strong>{p.done}</strong>
          <span className="mono">faites</span>
        </div>
        <div>
          <strong>{p.favorites}</strong>
          <span className="mono">favoris</span>
        </div>
        <div>
          <strong>{userData.customBooths.length}</strong>
          <span className="mono">ajoutées</span>
        </div>
      </section>

      <section>
        <h2 className="section-title">Nos souvenirs</h2>
        {memories.length === 0 ? (
          <p className="muted">Pas encore de cabine cochée. La première est sûrement tout près 😉</p>
        ) : (
          <ol className="memories">
            {memories.map((v) => (
              <li key={v.booth.id}>
                <button type="button" onClick={() => select(v.booth.id)}>
                  <span className="mono">{formatDay(v.state!.doneAt!)}</span>
                  <strong>{v.booth.name}</strong>
                  <span className="muted">{v.booth.city}</span>
                  <div className="memory-meta">
                    <KindBadge kind={v.booth.kind} />
                    {v.state?.rating && <StarRating value={v.state.rating} />}
                  </div>
                  {v.state?.note && <em>« {v.state.note} »</em>}
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="card">
        <h2 className="section-title">Partager entre nos deux téléphones</h2>
        <p className="muted">
          Les données restent sur ce téléphone. Exporte-les (AirDrop, Messages…), puis importe le fichier sur
          l'autre téléphone en choisissant « Fusionner ».
        </p>
        <div className="btn-row">
          <button type="button" className="btn" onClick={onExport}>
            <Icon name="share" size={18} /> Exporter
          </button>
          <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
            <Icon name="download" size={18} /> Importer
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </div>
        {pendingImport && (
          <div className="import-confirm">
            <p>
              Fichier lu : {Object.keys(pendingImport.states).length} cabines suivies,{' '}
              {pendingImport.customBooths.length} ajoutées.
            </p>
            <div className="btn-row">
              <button type="button" className="btn primary" onClick={() => confirmImport('merge')}>
                Fusionner
              </button>
              <button type="button" className="btn" onClick={() => confirmImport('replace')}>
                Remplacer
              </button>
              <button type="button" className="link-btn" onClick={() => setPendingImport(null)}>
                Annuler
              </button>
            </div>
          </div>
        )}
      </section>

      {!isStandalone() && (
        <section className="card">
          <h2 className="section-title">Installer l'app</h2>
          <p className="muted">
            Dans Safari : bouton <strong>Partager</strong> → <strong>Sur l'écran d'accueil</strong>. L'app
            s'ouvre alors en plein écran et vos données sont conservées durablement.
          </p>
        </section>
      )}

      {(geoStatus === 'denied' || geoStatus === 'unavailable') && (
        <section className="card">
          <h2 className="section-title">Localisation</h2>
          <p className="muted">
            Désactivée. Sur iPhone : Réglages › Confidentialité › Service de localisation › Sites Safari →
            « Lorsque l'app est active ».
          </p>
          <button type="button" className="btn" onClick={retryGeolocation}>
            Réessayer
          </button>
        </section>
      )}

      <section className="about">
        <p className="mono small">
          {views.length - userData.customBooths.length} cabines référencées
          {datasetDate && ` · données du ${formatDay(datasetDate.slice(0, 10))}`}
        </p>
        {attribution.map((a) => (
          <p key={a} className="mono small muted">
            {a}
          </p>
        ))}
        <p className="mono small muted">Fait avec ♥ pour nous deux.</p>
      </section>
    </div>
  );
}
