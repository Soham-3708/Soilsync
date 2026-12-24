import { useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  FileText,
  Home,
  Image as ImageIcon,
  Link2,
  Loader2,
  MapPin,
  Upload,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, CATEGORY_MAP } from '../data/seed';
import { api } from '../lib/api';
import { formatPrice } from '../lib/format';
import type { CategoryId, ListingType, Property, PropertyInput } from '../types';

interface ListingFormProps {
  mode: 'create' | 'edit';
  initial?: Property | null;
  onSubmit: (input: PropertyInput) => Promise<void>;
  submitLabel?: string;
  cancelTo?: string;
}

const MAX_IMAGES = 6;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

export default function ListingForm({
  mode,
  initial,
  onSubmit,
  submitLabel,
  cancelTo = '/dashboard',
}: ListingFormProps) {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState<CategoryId>(initial?.category ?? 'residential');
  const [listingType, setListingType] = useState<ListingType>(initial?.listing_type ?? 'sale');
  const [price, setPrice] = useState(initial ? String(initial.price) : '');
  const [city, setCity] = useState(initial?.city ?? '');
  const [stateName, setStateName] = useState(initial?.state ?? '');
  const [acreage, setAcreage] = useState(initial ? String(initial.acreage) : '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [highlights, setHighlights] = useState((initial?.highlights ?? []).join('\n'));
  const [phone, setPhone] = useState(initial?.owner_phone ?? user?.phone ?? '');
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [imageUrl, setImageUrl] = useState('');
  const [imageError, setImageError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const clearError = (key: string) => {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const addImageUrl = () => {
    const value = imageUrl.trim();
    setImageError(null);
    if (!value) return;
    if (!/^https?:\/\//i.test(value) && !value.startsWith('/images/')) {
      setImageError('Enter a full image URL starting with https://, or upload a photo from your device.');
      return;
    }
    if (images.length >= MAX_IMAGES) {
      setImageError(`You can add up to ${MAX_IMAGES} photos.`);
      return;
    }
    if (images.includes(value)) {
      setImageError('That photo has already been added.');
      return;
    }
    setImages((current) => [...current, value]);
    setImageUrl('');
    clearError('images');
  };

  const handleFiles = async (fileList: FileList | null) => {
    const files = Array.from(fileList ?? []);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (files.length === 0) return;

    setImageError(null);
    const remaining = MAX_IMAGES - images.length;
    if (remaining <= 0) {
      setImageError(`You can add up to ${MAX_IMAGES} photos. Remove one to add another.`);
      return;
    }

    const chosen = files.slice(0, remaining);
    for (const file of chosen) {
      if (!file.type.startsWith('image/')) {
        setImageError('Only image files (JPG, PNG, or WebP) can be uploaded.');
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setImageError('Each photo must be smaller than 10 MB.');
        return;
      }
    }

    setUploading(true);
    try {
      for (const file of chosen) {
        const url = await api.properties.uploadImage(file, user?.id);
        setImages((current) => (current.length >= MAX_IMAGES ? current : [...current, url]));
      }
      clearError('images');
      if (files.length > remaining) {
        setImageError(`Only ${MAX_IMAGES} photos are allowed, so we added the first ${remaining}.`);
      }
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Photo upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index: number) => {
    setImages((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setImageError(null);
  };

  const makeCover = (index: number) => {
    if (index === 0) return;
    setImages((current) => {
      const next = [...current];
      const [selected] = next.splice(index, 1);
      next.unshift(selected);
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const nextErrors: Record<string, string> = {};
    const priceNumber = Number(price);
    const acreageNumber = Number(acreage);

    if (title.trim().length < 6) {
      nextErrors.title = 'Give your listing a descriptive title (at least 6 characters).';
    }
    if (!price || !Number.isFinite(priceNumber) || priceNumber <= 0) {
      nextErrors.price =
        listingType === 'rent'
          ? 'Enter a valid monthly rent greater than zero.'
          : 'Enter a valid asking price greater than zero.';
    }
    if (city.trim().length < 2) nextErrors.city = 'Enter the city, town, or region.';
    if (stateName.trim().length < 2) nextErrors.state = 'Enter the state.';
    if (!acreage || !Number.isFinite(acreageNumber) || acreageNumber <= 0) {
      nextErrors.acreage = 'Enter the parcel size in acres.';
    }
    if (description.trim().length < 40) {
      nextErrors.description = 'Add at least a couple of sentences (40 characters or more).';
    }
    if (images.length === 0) {
      nextErrors.images = 'Add at least one photo so buyers can see the land.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setError('Please review the highlighted fields below.');
      const firstKey = Object.keys(nextErrors)[0];
      const target = document.getElementById(`listing-${firstKey}`);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        window.setTimeout(() => target.focus({ preventScroll: true }), 280);
      }
      return;
    }

    const parsedHighlights = highlights
      .split(/\n/)
      .map((line) => line.replace(/^[\s•\-–—*]+/, '').trim())
      .filter(Boolean)
      .slice(0, 6);

    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        category,
        listing_type: listingType,
        price: priceNumber,
        city: city.trim(),
        state: stateName.trim(),
        acreage: acreageNumber,
        images,
        highlights: parsedHighlights,
        owner_phone: phone.trim() || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We couldn’t save your listing. Please try again.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  const previewPrice =
    price && Number(price) > 0
      ? formatPrice(Number(price), listingType)
      : listingType === 'rent'
        ? '$0/mo'
        : '$0';
  const previewLocation = [city.trim(), stateName.trim()].filter(Boolean).join(', ');
  const busy = submitting || uploading;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="listing-form grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-10"
    >
      <div className="min-w-0 space-y-6">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[16px] border border-[#e9cbc3] bg-[#f8eae6]/90 px-4 py-3.5 text-[13px] leading-relaxed text-danger shadow-[0_18px_40px_-30px_rgba(163,74,58,0.5)] backdrop-blur-md"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>{error}</p>
          </div>
        )}

        {/* 01 — The essentials */}
        <section className="glass-panel rounded-[28px] p-5 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] border border-white/75 bg-white/55 text-gold-dark shadow-[0_14px_30px_-20px_rgba(35,35,33,0.45)] backdrop-blur-md">
              <Home size={20} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-dark">
                Step 01
              </span>
              <h2 className="mt-1 text-[26px] font-semibold leading-[1.15] tracking-[-0.025em] text-ink sm:text-[29px]">
                The essentials
              </h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
                Name your parcel, choose its character, and set your price.
              </p>
            </div>
          </div>

          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="listing-title" className="field-label">
                Listing title
              </label>
              <input
                id="listing-title"
                type="text"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  clearError('title');
                }}
                placeholder="e.g. Alder Ridge Meadow"
                maxLength={80}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? 'listing-title-error' : undefined}
                className="field"
              />
              {errors.title && (
                <p id="listing-title-error" className="field-error">
                  {errors.title}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="listing-category" className="field-label">
                Property type
              </label>
              <select
                id="listing-category"
                value={category}
                onChange={(event) => setCategory(event.target.value as CategoryId)}
                className="field"
              >
                {CATEGORIES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              <p className="field-hint">{CATEGORY_MAP[category]?.tagline}</p>
            </div>

            <div>
              <p className="field-label">Listing type</p>
              <div
                className="grid h-12 grid-cols-2 rounded-[14px] border border-white/80 bg-white/45 p-1 backdrop-blur-md"
                role="group"
                aria-label="Listing type"
              >
                {([
                  { value: 'sale', label: 'For Sale' },
                  { value: 'rent', label: 'For Rent' },
                ] as const).map((option) => {
                  const active = listingType === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setListingType(option.value)}
                      className={`rounded-[10px] text-[11px] font-bold uppercase tracking-[0.08em] transition-all duration-300 ${
                        active
                          ? 'bg-ink text-cream shadow-[0_10px_22px_-14px_rgba(35,35,33,0.8)]'
                          : 'text-muted hover:bg-white/60 hover:text-ink'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="listing-price" className="field-label">
                {listingType === 'rent' ? 'Monthly rent' : 'Asking price'} (USD)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted">
                  $
                </span>
                <input
                  id="listing-price"
                  type="number"
                  min={0}
                  step="any"
                  inputMode="decimal"
                  value={price}
                  onChange={(event) => {
                    setPrice(event.target.value);
                    clearError('price');
                  }}
                  placeholder={listingType === 'rent' ? '2400' : '285000'}
                  aria-invalid={Boolean(errors.price)}
                  aria-describedby={errors.price ? 'listing-price-error' : undefined}
                  className="field pl-7"
                />
              </div>
              {errors.price && (
                <p id="listing-price-error" className="field-error">
                  {errors.price}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="listing-acreage" className="field-label">
                Acreage
              </label>
              <div className="relative">
                <input
                  id="listing-acreage"
                  type="number"
                  min={0}
                  step="any"
                  inputMode="decimal"
                  value={acreage}
                  onChange={(event) => {
                    setAcreage(event.target.value);
                    clearError('acreage');
                  }}
                  placeholder="2.4"
                  aria-invalid={Boolean(errors.acreage)}
                  aria-describedby={errors.acreage ? 'listing-acreage-error' : undefined}
                  className="field pr-14"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-muted">
                  acres
                </span>
              </div>
              {errors.acreage && (
                <p id="listing-acreage-error" className="field-error">
                  {errors.acreage}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* 02 — Location */}
        <section className="glass-panel rounded-[28px] p-5 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] border border-white/75 bg-white/55 text-gold-dark shadow-[0_14px_30px_-20px_rgba(35,35,33,0.45)] backdrop-blur-md">
              <MapPin size={20} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-dark">
                Step 02
              </span>
              <h2 className="mt-1 text-[26px] font-semibold leading-[1.15] tracking-[-0.025em] text-ink sm:text-[29px]">
                Where it lives
              </h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
                Pin down the location and tell buyers how to reach you.
              </p>
            </div>
          </div>

          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="listing-city" className="field-label">
                City or region
              </label>
              <input
                id="listing-city"
                type="text"
                value={city}
                onChange={(event) => {
                  setCity(event.target.value);
                  clearError('city');
                }}
                placeholder="e.g. Aspen"
                aria-invalid={Boolean(errors.city)}
                aria-describedby={errors.city ? 'listing-city-error' : undefined}
                className="field"
              />
              {errors.city && (
                <p id="listing-city-error" className="field-error">
                  {errors.city}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="listing-state" className="field-label">
                State
              </label>
              <input
                id="listing-state"
                type="text"
                value={stateName}
                onChange={(event) => {
                  setStateName(event.target.value);
                  clearError('state');
                }}
                placeholder="e.g. Colorado"
                aria-invalid={Boolean(errors.state)}
                aria-describedby={errors.state ? 'listing-state-error' : undefined}
                className="field"
              />
              {errors.state && (
                <p id="listing-state-error" className="field-error">
                  {errors.state}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="listing-phone" className="field-label">
                Contact phone <span className="font-normal tracking-normal text-muted">(optional)</span>
              </label>
              <input
                id="listing-phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="(555) 000-0000"
                className="field"
              />
              <p className="field-hint">
                Shown on your listing so serious buyers can call. Leave blank to keep conversations
                in your dashboard inbox.
              </p>
            </div>
          </div>
        </section>

        {/* 03 — Description */}
        <section className="glass-panel rounded-[28px] p-5 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] border border-white/75 bg-white/55 text-gold-dark shadow-[0_14px_30px_-20px_rgba(35,35,33,0.45)] backdrop-blur-md">
              <FileText size={20} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-dark">
                Step 03
              </span>
              <h2 className="mt-1 text-[26px] font-semibold leading-[1.15] tracking-[-0.025em] text-ink sm:text-[29px]">
                Tell its story
              </h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
                Describe the terrain, views, and details that make this land special.
              </p>
            </div>
          </div>

          <div className="mt-7 space-y-5">
            <div>
              <label htmlFor="listing-description" className="field-label">
                Description
              </label>
              <textarea
                id="listing-description"
                rows={6}
                value={description}
                onChange={(event) => {
                  setDescription(event.target.value);
                  clearError('description');
                }}
                placeholder="Describe the terrain, views, access, nearby towns, utilities, and any surveys or permits already in place…"
                aria-invalid={Boolean(errors.description)}
                aria-describedby={errors.description ? 'listing-description-error' : undefined}
                className="field"
              />
              {errors.description ? (
                <p id="listing-description-error" className="field-error">
                  {errors.description}
                </p>
              ) : (
                <p className="field-hint">
                  {description.trim().length} characters — at least 40 recommended.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="listing-highlights" className="field-label">
                Highlights <span className="font-normal tracking-normal text-muted">(optional)</span>
              </label>
              <textarea
                id="listing-highlights"
                rows={4}
                value={highlights}
                onChange={(event) => setHighlights(event.target.value)}
                placeholder={'South-facing valley views\nUtilities at the boundary\nPaved road access'}
                className="field"
              />
              <p className="field-hint">One highlight per line, up to six. Short and specific works best.</p>
            </div>
          </div>
        </section>

        {/* 04 — Photos */}
        <section className="glass-panel rounded-[28px] p-5 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] border border-white/75 bg-white/55 text-gold-dark shadow-[0_14px_30px_-20px_rgba(35,35,33,0.45)] backdrop-blur-md">
              <ImageIcon size={20} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-dark">
                Step 04
              </span>
              <h2 className="mt-1 text-[26px] font-semibold leading-[1.15] tracking-[-0.025em] text-ink sm:text-[29px]">
                The gallery
              </h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
                Lead with your best shot — the first photo becomes your cover.
              </p>
            </div>
          </div>

          <div id="listing-images" tabIndex={-1} className="mt-7 outline-none">
            {images.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {images.map((image, index) => (
                  <div
                    key={`${image.slice(0, 48)}-${index}`}
                    className="group relative aspect-[4/3] overflow-hidden rounded-[16px] border border-white/75 bg-sand shadow-[0_18px_36px_-26px_rgba(35,35,33,0.5)]"
                  >
                    <img
                      src={image}
                      alt={`Listing photo ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                    {index === 0 && (
                      <span className="absolute left-2 top-2 rounded-full border border-white/70 bg-cream/75 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-ink shadow-sm backdrop-blur-md">
                        Cover
                      </span>
                    )}
                    <div className="absolute right-2 top-2 flex items-center gap-1.5">
                      {index > 0 && (
                        <button
                          type="button"
                          onClick={() => makeCover(index)}
                          className="rounded-full border border-white/70 bg-cream/85 px-2.5 py-1.5 text-[10px] font-semibold leading-none text-ink shadow-sm backdrop-blur-md transition-colors hover:bg-white"
                        >
                          Make cover
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        aria-label={`Remove photo ${index + 1}`}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-white/70 bg-cream/85 text-ink shadow-sm backdrop-blur-md transition-colors hover:bg-white hover:text-danger"
                      >
                        <X size={12} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {images.length < MAX_IMAGES && (
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={(event) => {
                  event.preventDefault();
                  setDragActive(false);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragActive(false);
                  handleFiles(event.dataTransfer.files);
                }}
                className={`rounded-[22px] border-2 border-dashed p-4 backdrop-blur-md transition-all duration-200 sm:p-6 ${
                  images.length > 0 ? 'mt-4' : ''
                } ${
                  dragActive
                    ? 'border-gold-dark bg-gold-light/40'
                    : 'border-white/85 bg-white/40 hover:border-gold/60 hover:bg-white/55'
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(event) => handleFiles(event.target.files)}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading || images.length >= MAX_IMAGES}
                    className="btn btn-primary h-11 shrink-0 px-5"
                  >
                    {uploading ? (
                      <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload size={15} aria-hidden="true" />
                    )}
                    {uploading ? 'Uploading…' : 'Upload photos'}
                  </button>
                  <p className="text-[13px] leading-relaxed text-muted">
                    Drag &amp; drop photos here, or choose files from your device. JPG, PNG, or
                    WebP up to 10 MB each.
                  </p>
                </div>
                <div className="mt-4 flex min-w-0 gap-2">
                  <div className="relative min-w-0 flex-1">
                    <Link2
                      size={15}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      type="url"
                      value={imageUrl}
                      onChange={(event) => {
                        setImageUrl(event.target.value);
                        setImageError(null);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          addImageUrl();
                        }
                      }}
                      aria-label="Image URL"
                      placeholder="Or paste an image URL (https://…)"
                      className="field h-11 pl-9 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={addImageUrl}
                    disabled={!imageUrl.trim() || images.length >= MAX_IMAGES}
                    className="btn btn-outline h-11 shrink-0 px-4"
                  >
                    Add
                  </button>
                </div>
              </div>
            )}

            {imageError && (
              <p className="field-error" role="alert">
                {imageError}
              </p>
            )}
            {errors.images && (
              <p className="field-error" role="alert">
                {errors.images}
              </p>
            )}
            <p className="field-hint">
              JPG, PNG, or WebP. Up to {MAX_IMAGES} photos — {images.length}/{MAX_IMAGES} added.
            </p>
          </div>
        </section>

        <div className="glass-panel flex flex-col gap-4 rounded-[24px] p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-[250px] text-[12.5px] leading-relaxed text-muted">
            A real person reviews every listing before it goes live — usually within one business
            day.
          </p>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
            <Link to={cancelTo} className="btn btn-ghost">
              Cancel
            </Link>
            <button
              type="submit"
              disabled={busy}
              className="btn btn-primary h-12 px-7 shadow-[0_18px_36px_-22px_rgba(35,35,33,0.8)]"
            >
              {submitting && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
              {submitLabel ?? (mode === 'edit' ? 'Save changes' : 'Submit for review')}
            </button>
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <aside className="space-y-5 lg:sticky lg:top-[92px] lg:self-start">
        <div className="glass-card rounded-[26px] p-2.5">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[19px] bg-gradient-to-br from-sand via-cream to-gold-light/50">
            {images[0] ? (
              <img src={images[0]} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-muted">
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/70 bg-white/50 text-gold-dark backdrop-blur-md">
                  <ImageIcon size={20} aria-hidden="true" />
                </span>
                <span className="text-[12px] font-semibold leading-relaxed">
                  Your cover photo appears here
                </span>
              </div>
            )}
            <span className="absolute left-3.5 top-3.5 rounded-full border border-white/70 bg-cream/75 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink shadow-[0_10px_22px_-14px_rgba(0,0,0,0.5)] backdrop-blur-md">
              Live preview
            </span>
          </div>
          <div className="relative z-[1] -mt-7 mx-1.5 rounded-[19px] border border-white/75 bg-cream/85 p-5 shadow-[0_22px_44px_-30px_rgba(35,35,33,0.5)] backdrop-blur-xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-gold-dark">
              {CATEGORY_MAP[category]?.name} · {listingType === 'rent' ? 'For Rent' : 'For Sale'}
            </p>
            <h3 className="mt-2 text-[22px] font-semibold leading-[1.2] tracking-[-0.02em] text-ink">
              {title.trim() || 'Your listing title'}
            </h3>
            <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-muted">
              <MapPin size={13} className="shrink-0 text-gold-dark" aria-hidden="true" />
              <span className="truncate">{previewLocation || 'City, State'}</span>
            </p>
            <div className="mt-4 flex items-end justify-between gap-3 border-t border-ink/10 pt-3.5">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-muted">
                  {listingType === 'rent' ? 'Monthly lease' : 'Asking price'}
                </p>
                <p className="mt-1 text-[20px] font-bold leading-none tracking-[-0.01em] text-ink">
                  {previewPrice}
                </p>
              </div>
              <span className="mb-0.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-gold-dark">
                Preview
              </span>
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-[26px] p-5 sm:p-6">
          <h3 className="text-[20px] font-semibold leading-tight tracking-[-0.02em] text-ink">Make it stand out</h3>
          <p className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-gold-dark">
            What makes a great listing
          </p>
          <ul className="mt-4 space-y-3 text-[13px] leading-relaxed text-muted">
            {[
              'A clear, specific title that captures the property’s character.',
              'Honest detail on access, utilities, zoning, and views.',
              'Bright photos that show the land itself, not just the horizon.',
              'A price that reflects recent land sales in your area.',
            ].map((tip) => (
              <li key={tip} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/75 bg-white/60 text-gold-dark shadow-sm backdrop-blur-md">
                  <Check size={11} aria-hidden="true" />
                </span>
                {tip}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-[26px] border border-white/15 bg-ink/85 p-5 text-cream shadow-[0_28px_60px_-34px_rgba(0,0,0,0.7)] backdrop-blur-xl sm:p-6">
          <span className="eyebrow eyebrow-light">What happens next</span>
          <p className="mt-3 text-[13.5px] leading-relaxed text-cream/75">
            {mode === 'create'
              ? 'New listings are reviewed by the SoilSync team before going live, usually within one business day.'
              : 'Your changes are saved to your listing. Edited listings may be re-reviewed before appearing live.'}
          </p>
        </div>
      </aside>
    </form>
  );
}
