# Modus Components Override Documentation

## 1. Navbar Component

**File**: `src/components/common/Navbar/Navbar.css`

**Overrides**:

- **Component**: `modus-wc-navbar`
- **Modifications**:
  - Added border-bottom with color `#e0e1e9`
  - Adjusted padding and margin for the Trimble logo button (removed left and right padding, removed right margin)
  - Set transparent background for user button
  - Set white background for borderless buttons except the Trimble logo

```css
modus-wc-navbar .modus-wc-navbar {
  border-bottom: 1px solid #e0e1e9;
}

modus-wc-navbar
  .modus-wc-navbar
  [slot="start"]
  .trimble-logo.modus-wc-btn.modus-wc-btn-borderless.modus-wc-btn-primary {
  padding-right: 0;
  margin-right: 0;
  padding-left: 0;
}

modus-wc-navbar
  .modus-wc-navbar
  [slot="end"]
  .user-button.modus-wc-btn.modus-wc-btn-borderless.modus-wc-btn-primary {
  background-color: transparent;
}

modus-wc-navbar
  .modus-wc-navbar:not(.trimble-logo)
  .modus-wc-btn.modus-wc-btn-borderless.modus-wc-btn-primary {
  background-color: white;
}
```

## 2. Text Input Component

**File**: `src/components/common/FormSectionInput/FormSectionInput.css`

**Overrides**:

- **Component**: `modus-wc-text-input`
- **Modifications**:
  - Set font-weight to normal for input labels
  - Reduced font size to 0.8rem for small input labels
  - Set input font size to 0.8rem and color to `#585c65`
  - Added dynamic border color based on field message type (error, info, success, warning)

```css
modus-wc-text-input .modus-wc-input-label {
  font-weight: normal;
}

modus-wc-text-input .modus-wc-input-label.modus-wc-input-label-size-sm {
  font-size: 0.8rem;
}

modus-wc-text-input .modus-wc-input input {
  font-size: 0.8rem;
  color: #585c65;
}

.form-section-input-wrapper[data-field-message-type]
  modus-wc-text-input
  .modus-wc-input {
  border-color: var(--current-field-border-color);
}
```

## 3. Autocomplete Component

**File**: `src/components/common/FormSectionAutocomplete/FormSectionAutocomplete.css`

**Overrides**:

- **Component**: `modus-wc-autocomplete`
- **Modifications**:
  - Set border-radius to 0.5rem for input borders
  - Set font-weight to normal and added padding-bottom to input labels
  - Set font-size to 0.8rem for small input labels
  - Removed margin-inline-end from collapse icons (set to 0)
  - Set menu item labels font size to 0.8rem and color to `#585c65`
  - Set menu border-radius to 0.7rem and max-height to 6rem
  - Added dynamic border color based on field message type

```css
modus-wc-autocomplete.modus-wc-autocomplete .modus-wc-input-bordered {
  border-radius: 0.5rem;
}

modus-wc-autocomplete.modus-wc-autocomplete .modus-wc-input-label {
  font-weight: normal;
  padding-bottom: 0.5rem;
}

modus-wc-input-label .modus-wc-input-label.modus-wc-input-label-size-sm {
  font-size: 0.8rem;
}

modus-wc-collapse .modus-wc-collapse modus-wc-icon {
  margin-inline-end: 0;
}

.modus-wc-menu-item-labels {
  font-size: 0.8rem;
  color: #585c65;
}

.form-section-autocomplete-wrapper[data-field-message-type]
  modus-wc-autocomplete
  .modus-wc-input-bordered {
  border-color: var(--current-field-border-color);
}

modus-wc-autocomplete.modus-wc-autocomplete .modus-wc-menu {
  border-radius: 0.7rem;
  max-height: 6rem;
}
```

## 4. TextArea Component

**File**: `src/components/common/FormSectionTextArea/FormSectionTextArea.css`

**Overrides**:

- **Component**: `modus-wc-textarea`
- **Modifications**:
  - Set text color to `#585c65`
  - Set font-weight to normal for input labels
  - Set label color to black
  - Added dynamic border color based on field message type

```css
modus-wc-textarea {
  color: #585c65;
}

modus-wc-textarea .modus-wc-input-label {
  font-weight: normal;
  color: black;
}

.form-section-textarea-wrapper[data-field-message-type]
  modus-wc-textarea
  textarea {
  border-color: var(--current-field-border-color);
}
```

## 5. Select Component

**File**: `src/components/common/FormSectionSelect/FormSectionSelect.css`

**Overrides**:

- **Component**: `modus-wc-select`
- **Modifications**:
  - Set padding to 0 and width to 100%
  - Set font-weight to normal for small input labels
  - Set border-radius to 0.25rem
  - Added padding-bottom of 8px to labels
  - Set font-size to 0.8rem and color to `#585c65` for small select elements
  - Added dynamic border color based on field message type
  - Removed native select appearance when loading state is active

```css
modus-wc-select {
  padding: 0;
  width: 100%;
}

modus-wc-select
  modus-wc-input-label
  .modus-wc-input-label.modus-wc-input-label-size-sm {
  font-weight: normal;
  border-radius: 0.25rem;
  padding-bottom: 8px;
}

modus-wc-select .modus-wc-select-sm {
  font-size: 0.8rem;
  color: #585c65;
}

.form-section-select-wrapper[data-field-message-type] modus-wc-select select {
  border-color: var(--current-field-border-color);
}

.form-section-select-wrapper.loading modus-wc-select select {
  appearance: none;
  -webkit-appearance: none;
  -moz-appearance: none;
  background-image: none;
  padding-right: 2.5rem;
}
```

## 6. Date Component

**File**: `src/components/common/FormSectionDate/FormSectionDate.css`

**Overrides**:

- **Component**: `modus-wc-date`
- **Modifications**:
  - Set font-weight to normal for small input labels
  - Set border-radius to 0.25rem
  - Added padding-bottom of 8px to labels
  - Set date input font size to 0.8rem and color to `#585c65`
  - Adjusted calendar icon button position (right: 0.8rem)
  - Set calendar icon font size to 1rem
  - Added dynamic border color based on field message type

```css
modus-wc-date
  modus-wc-input-label
  .modus-wc-input-label.modus-wc-input-label-size-sm {
  font-weight: normal;
  border-radius: 0.25rem;
  padding-bottom: 8px;
}

modus-wc-date .modus-wc-date-input {
  font-size: 0.8rem;
  color: #585c65;
}

.form-section-date-wrapper[data-field-message-type]
  modus-wc-date
  .modus-wc-date-input {
  border-color: var(--current-field-border-color);
}

modus-wc-date .date-input-container .calendar-icon-button {
  right: 0.8rem;
}

modus-wc-date .date-input-container .calendar-icon-button modus-wc-icon i {
  font-size: 1rem;
}
```

## 7. Input Feedback Component

**File**: `src/components/common/FeedbackWithoutIcon/FeedBackWithoutIcon.css`

**Overrides**:

- **Component**: `modus-wc-input-feedback`
- **Modifications**:
  - Set background color to transparent
  - Changed display to block
  - Removed padding and set margin to 8px top only
  - Set font-weight to normal
  - Hid the icon completely using `display: none !important`

```css
modus-wc-input-feedback .modus-wc-input-feedback.modus-wc-input-feedback {
  background-color: transparent;
  display: block;
  padding: 0;
  margin: 8px 0 0 0;
  font-weight: normal;
}

modus-wc-input-feedback modus-wc-icon {
  display: none !important;
}
```

## 8. Collapse Component

**File**: `src/components/common/FormSectionCollapse/FormSectionCollapse.css`

**Overrides**:

- **Component**: `modus-wc-collapse`
- **Modifications**:
  - Set width to 100%
  - Set background color to white, border to 1.5px solid `#f1f1f6`, and border-radius to 15px
  - Set title font-weight to bold and font-size to 1rem
  - Ensured title color remains black on focus and hover
  - Set open collapse title to have white background and black text

```css
modus-wc-collapse {
  width: 100%;
}

modus-wc-collapse .modus-wc-collapse {
  background-color: #ffff;
  border: 1.5px solid #f1f1f6;
  border-radius: 15px;
}

modus-wc-collapse .modus-wc-collapse .modus-wc-collapse-title {
  font-weight: bold;
  font-size: 1rem;
}

modus-wc-collapse .modus-wc-collapse .modus-wc-collapse-title:focus {
  color: black;
}

modus-wc-collapse .modus-wc-collapse .modus-wc-collapse-title:hover {
  color: black;
}

modus-wc-collapse
  .modus-wc-collapse.modus-wc-collapse-arrow.modus-wc-collapse-open
  .modus-wc-collapse-title {
  background-color: white;
  color: black;
}
```

## 9. File Dropzone Component

**File**: `src/components/common/FormSectionDropzone/FormSectionDropzone.css`

**Overrides**:

- **Component**: `modus-wc-file-dropzone`
- **Modifications**:
  - Set display to flex and width to 100%
  - Set margin-top to 0.6rem for the dropzone container
  - Customized dropzone content with transparent background, 8rem min-height, and 0.7rem border-radius
  - Set disabled state styling with `#cbcdd6` border and `#f1f1f6` background
  - Removed bottom margin from typography elements within dropzone
  - Customized success state with transparent background and `#6a6e79` border
  - Hid default content span on success and showed custom div
  - Added custom warning icon SVG for invalid file type state

```css
modus-wc-file-dropzone {
  display: flex;
  width: 100%;
}

modus-wc-file-dropzone .modus-wc-file-dropzone {
  margin-top: 0.6rem;
  width: 100%;
}

modus-wc-file-dropzone .modus-wc-file-dropzone .dropzone-content {
  width: 100%;
  background-color: transparent;
  height: 100%;
  min-height: 8rem;
  border-radius: 0.7rem;
}

modus-wc-file-dropzone
  .modus-wc-file-dropzone:has(input:disabled)
  .dropzone-content {
  border-color: #cbcdd6;
  background-color: #f1f1f6;
}

.dropzone-label modus-wc-typography p {
  margin-bottom: 0;
  font-size: 0.8rem;
}

.dropzone-upload-instructions-text-container modus-wc-typography p {
  margin-bottom: 0;
}

.dropzone-max-files-reached-container modus-wc-typography p {
  margin-bottom: 0;
}

modus-wc-file-dropzone
  .modus-wc-file-dropzone
  .dropzone-content.upload-success {
  background-color: transparent;
  border-color: #6a6e79;
}

modus-wc-file-dropzone
  .modus-wc-file-dropzone
  .dropzone-content.upload-success
  .default-content
  > span {
  display: none !important;
}

modus-wc-file-dropzone
  .modus-wc-file-dropzone
  .dropzone-content.upload-success
  .default-content
  > div {
  display: block !important;
}

modus-wc-file-dropzone
  .modus-wc-file-dropzone
  .dropzone-content.invalid-file-type
  .default-content
  > span::before {
  content: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 24 24'%3E%3Cpath d='M22.87 19.04 13.72 3c-.76-1.33-2.68-1.33-3.44 0L1.13 19.04C.38 20.36 1.33 22 2.85 22h18.3c1.52 0 2.47-1.64 1.72-2.96m-11.92-9.9c0-.63.45-1.15 1.06-1.15s1.06.51 1.06 1.15c0 .04-.01.12-.01.14l-.39 5.04c-.04.44-.3.7-.66.7s-.62-.26-.66-.7l-.4-5.04zm1.06 9.89c-.67 0-1.21-.54-1.21-1.21s.54-1.19 1.21-1.19 1.21.54 1.21 1.19-.54 1.21-1.21 1.21'/%3E%3C/svg%3E");
  display: block;
  text-align: center;
  margin-right: 0.5rem;
}
```

## 10. Modal Component (Search Table Modal)

**File**: `src/components/common/FormSectionSearchTableModal/FormSectionSearchTableModal.css`

**Overrides**:

- **Component**: `modus-wc-modal`
- **Modifications**:
  - Set modal box width to 100% with minimum width of 90vw
  - Set height to `calc(100vh - 125px)`
  - Set padding to `1rem 1.5rem` (horizontal padding increased)
  - Added border-radius of 0.5rem
  - Set background color to white
  - Set overflow to hidden
  - Removed bottom padding and adjusted top padding for `modus-wc-py-4` class
  - Set backdrop background color to `rgba(0, 0, 0, 0.2)`

- **Component**: `modus-wc-table`
- **Modifications**:
  - Set border-radius to 0.5rem for table overflow container
  - Removed borders from compact table cells except right border
  - Removed right border from last cell in each row

- **Component**: `modus-wc-typography`
- **Modifications**:
  - Removed margin from paragraph elements

- **Component**: `modus-wc-text-input` (within search)
- **Modifications**:
  - Set font-weight to normal for search input

```css
modus-wc-modal .modus-wc-modal[open] .modus-wc-modal-box {
  width: 100%;
  min-width: 90vw;
  height: calc(100vh - 125px);
  padding: 1rem 1.5rem;
  border-radius: 0.5rem;
  background-color: white;
  overflow: hidden;
}

modus-wc-modal .modus-wc-py-4 {
  padding-bottom: 0;
  padding-top: 0.7rem;
}

modus-wc-table .modus-wc-overflow-x-auto {
  border-radius: 0.5rem;
}

.modus-wc-table.modus-wc-table-density-compact td,
.modus-wc-table.modus-wc-table-density-compact th {
  border: none;
  border-right: 1px solid #e0e0e0;
}

.modus-wc-table.modus-wc-table-density-compact td:last-child,
.modus-wc-table.modus-wc-table-density-compact th:last-child {
  border-right: none;
}

modus-wc-typography p {
  margin: 0;
}

.form-section-search-table-search modus-wc-text-input input {
  font-weight: normal;
}

.modus-wc-modal::backdrop,
.modus-wc-modal:not(dialog:not(.modus-wc-modal-open)) {
  background-color: rgba(0, 0, 0, 0.2);
}
```

## 11. Table Component

**File**: `src/views/HomePage/components/Dashboard/Dashboard.css`

**Overrides**:

- **Component**: `modus-wc-table`
- **Modifications**:
  - Set table header text color to black
  - Set table width to 100%
  - Set text input width to 25% within frame-63

```css
.modus-wc-table th {
  color: black;
}

.modus-table-fullwidth {
  width: 100%;
}

modus-wc-table {
  width: 100%;
}

.frame-63 modus-wc-text-input {
  width: 25%;
}
```

## 12. Badge Component

**File**: `src/views/HomePage/components/Dashboard/Dashboard.css`

**Overrides**:

- **Component**: `modus-wc-badge`
- **Modifications**:
  - Set custom background colors for different badge types:
    - Success: `#E0ECCFCC`
    - Error: `#FBD4D7CC`
    - Primary: `#DCEDF980`
    - Warning: `#fff5e4`
  - Set counter badge text color to black and width to 100%

```css
.modus-wc-badge-success {
  background-color: #e0eccfcc;
}

.modus-wc-badge-error {
  background-color: #fbd4d7cc;
}

.modus-wc-badge-primary {
  background-color: #dcedf980;
  border-color: #dcedf980;
}

.modus-wc-badge-warning {
  background-color: #fff5e4;
}

modus-wc-badge .modus-wc-badge.modus-wc-badge-counter {
  color: black;
  width: 100%;
}
```

## 13. Progress Component

**File**: `src/views/HomePage/components/Dashboard/Dashboard.css`

**Overrides**:

- **Component**: `modus-wc-progress`
- **Modifications**:
  - Set progress bar color to `#252A2E`

```css
modus-wc-progress.modus-wc-progress-container .modus-wc-progress {
  color: #252a2e;
}
```

## 14. Typography Component - Warranty Claim Page Header

**File**: `src/views/WarrantyClaimPage/WarrantyClaimPage.css`

**Overrides**:

- **Component**: `modus-wc-typography`
- **Modifications**:
  - Set font-size to 1.5rem and margin-bottom to 1rem for 2xl text in warranty claim page header

**Note**: This file also contains custom animation styles (fadeInUp keyframes with staggered delays) for page elements, which are not Modus overrides but enhance the user experience with smooth entry animations.

```css
modus-wc-typography.warrantyclaimpage-header-text .modus-wc-text-2xl {
  font-size: 1.5rem;
  margin-bottom: 1rem;
}
```

## 15. Typography Component - Hero Banner

**File**: `src/views/HomePage/components/HeroBanner/HeroBanner.css`

**Overrides**:

- **Component**: `modus-wc-typography`
- **Modifications**:
  - Set font-size to 2.3rem for large text in hero overlay

```css
.hero-overlay modus-wc-typography .modus-wc-text-lg {
  font-size: 2.3rem;
}
```

## 16. Chip Component

**File**: `src/views/HomePage/components/HeroBanner/HeroBanner.css`

**Overrides**:

- **Component**: `modus-wc-chip`
- **Modifications**:
  - Set border-radius to 16px
  - Set font-size to 0.8rem for small chips

```css
.hero-chips modus-wc-chip .modus-wc-chip.modus-wc-btn.modus-wc-btn-sm {
  border-radius: 16px;
  font-size: 0.8rem;
}
```

## 17. Progress Component - Radial Progress (StatCard)

**File**: `src/views/HomePage/components/StatCard/StatCard.css`

**Overrides**:

- **Component**: `modus-wc-progress` (radial variant)
- **Modifications**:
  - Set radial progress color to use CSS variable `--radial-progress-color`
  - Set radial progress label color to `#6a6e79`

```css
.progress-container
  modus-wc-progress.modus-wc-progress-container
  .modus-wc-radial-progress {
  color: var(--radial-progress-color);
}

.progress-container
  modus-wc-progress.modus-wc-progress-container
  .modus-wc-radial-progress-label {
  color: #6a6e79;
}
```

## 18. Typography Component - StatCard Value

**File**: `src/views/HomePage/components/StatCard/StatCard.css`

**Overrides**:

- **Component**: `modus-wc-typography`
- **Modifications**:
  - Set font-size to 36px for large text in stat value

```css
modus-wc-typography.stat-value .modus-wc-text-lg {
  font-size: 36px;
}
```

## 19. Disabled Input Styling - Product Information

**File**: `src/views/WarrantyClaimPage/components/ProductInformation/ProductInformation.css`

**Overrides**:

- **Components**: `modus-wc-text-input`, `modus-wc-select` (disabled state)
- **Modifications**:
  - Set opacity to 1 for disabled inputs
  - Set cursor to default with `!important` for disabled inputs
  - Set background color to white for disabled input containers
  - Set text color to `#585c65` for disabled inputs
  - Removed border for disabled inputs
  - Set cursor to default for disabled input containers
  - Set select text color to transparent when disabled

```css
.productinformation-formcontent-container input:disabled {
  opacity: 1;
  cursor: default !important;
}

.productinformation-formcontent-container
  .modus-wc-input:has(> input[disabled]) {
  background-color: white;
  color: #585c65;
  border: none;
  cursor: default !important;
}

.productinformation-formcontent-container .modus-wc-select[disabled] {
  background-color: white;
  color: transparent;
  border: none;
}
```

## 20. Global Spacing Override

**File**: `src/init/Main/main.css`

**Overrides**:

- **Component**: Global CSS variables
- **Modifications**:
  - Set `--modus-wc-spacing-2xl` to 1rem (reduced from default)

```css
:root {
  --modus-wc-spacing-2xl: 1rem;
}
```

## Summary

The application has customized several Modus components to maintain a consistent design system while adapting to specific UI requirements. The most common overrides include:

1. **Font Styling**: Adjusting font weights, sizes, and colors to match the application's typography scale. Most form inputs use 0.8rem font size with `#585c65` color for consistency across text inputs, selects, dates, and autocomplete components.

2. **Component Sizing**: Setting widths to 100% for full-width components and adjusting padding/margins for proper spacing. This includes select components, collapse components, table components, and file dropzone components.

3. **Color Scheme**: Customizing colors for various states and components to align with the application's color palette, including:
   - Custom badge colors (success: `#E0ECCFCC`, error: `#FBD4D7CC`, primary: `#DCEDF980`, warning: `#fff5e4`)
   - Progress indicators (`#252A2E` for linear progress, variable colors for radial progress)
   - Stat card values using CSS variables for dynamic theming
   - Dropzone disabled state colors (`#cbcdd6` border, `#f1f1f6` background)
   - Modal backdrop with subtle transparency (`rgba(0, 0, 0, 0.2)`)

4. **Border Styling**: Modifying border radius, thickness, and color for a consistent look and feel:
   - Form components use 0.25rem border-radius (select, date)
   - Autocomplete uses 0.5rem border-radius for inputs and 0.7rem for menus
   - Collapse components use 15px border-radius with 1.5px solid borders
   - File dropzone uses 0.7rem border-radius
   - Modal boxes use 0.5rem border-radius
   - Table overflow containers use 0.5rem border-radius

5. **Field Validation States**: Implemented a comprehensive dynamic border color system using CSS variables (`--current-field-border-color`) that changes based on field message type (error, info, success, warning) across all form input components (text input, autocomplete, textarea, select, date).

6. **Feedback Components**: Customized input feedback to completely hide icons (`display: none !important`) and adjust spacing with transparent backgrounds for a cleaner, more minimal appearance.

7. **Modal Sizing & Layout**: Large search table modals are set to 90vw width and `calc(100vh - 125px)` height for optimal full-screen viewing experience with:
   - Horizontal padding of 1.5rem for better content spacing
   - Border-radius for modern appearance
   - Customized backdrop opacity
   - Redesigned footer layout with absolute positioning for sticky behavior

8. **Table Customization**: Extensive table styling for search modals including:
   - Removed cell borders in compact mode except right borders
   - Rounded corners on table containers
   - Custom cell border styling for cleaner appearance

9. **Disabled States**: Special styling for disabled inputs in product information to maintain readability while indicating non-editable state - opacity set to 1, white backgrounds, removed borders, and cursor set to default.

10. **Icon Spacing & Positioning**:
    - Removed inline-end margins from collapse icons
    - Adjusted positioning for input field icons and loaders with specific z-index layering
    - Customized calendar icon position and size in date inputs (right: 0.8rem, font-size: 1rem)
    - Positioned loader icons for select and autocomplete components

11. **File Upload Customization**: Extensive customization of the file dropzone component including:
    - Custom success and error states
    - Disabled state styling
    - Typography adjustments
    - Custom SVG icons for invalid file types
    - Hidden default content on success
    - File chip max-width set to 9rem for consistent sizing

12. **Loading States**: Custom styling for select components in loading state, removing native appearance and dropdown arrow to accommodate custom loader icons.

13. **Menu Customization**: Autocomplete menus have custom max-height (6rem) and border-radius (0.7rem) for better visual consistency.

14. **Typography Adjustments**: Removed default margins from typography elements in modals to prevent unwanted spacing and ensure consistent layout.

15. **Global Variables**: Reduced global spacing variable `--modus-wc-spacing-2xl` from default to 1rem for tighter, more compact layouts.

These overrides demonstrate how the application maintains the core functionality of Modus components while tailoring the visual presentation to fit the specific requirements of the Smart Entry Portal Frontend application. The consistent use of the `#585c65` color for text and 0.8rem font sizing creates a cohesive visual language across all form components.
