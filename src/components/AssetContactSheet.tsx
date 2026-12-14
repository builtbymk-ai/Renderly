import { useI18n } from "../i18n/LanguageContext";
import { formatSize } from "../utils/formatSize";

export interface AssetTile {
  name: string;
  width: number;
  height: number;
  blob: Blob;
  /** Object URL owned by BrandKitApp, revoked when the kit is replaced. */
  url: string;
}

/** Every generated asset, on a transparency checkerboard. */
export function AssetContactSheet({ assets }: { assets: AssetTile[] }) {
  const { t } = useI18n();

  return (
    <div className="mt-5">
      <p className="num mb-2.5 text-[11.5px] text-[var(--color-muted)]">
        {t("bkFilesCount", { count: assets.length })}
      </p>

      <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
        {assets.map((asset) => (
          <li
            key={asset.name}
            className="rounded-lg border border-[var(--color-line)] bg-[var(--color-surface)] p-1.5"
          >
            <div className="checker flex aspect-square items-center justify-center overflow-hidden rounded">
              <img
                src={asset.url}
                alt={asset.name}
                loading="lazy"
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <p
              className="mt-1.5 truncate text-[11.5px] font-medium text-[var(--color-ink-2)]"
              title={asset.name}
            >
              {asset.name}
            </p>
            <p className="num text-[10.5px] text-[var(--color-muted)]">
              {asset.width} × {asset.height} · {formatSize(asset.blob.size)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
