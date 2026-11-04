/**
 * @fileoverview Shared constants for form layout and styling
 *
 * This file contains constants that are used across components
 * for consistent layout and styling.
 */

/**
 * Number of fields to display per row in form grids
 * @type {number}
 */
export const FIELDS_PER_ROW = 3;

/**
 * CSS string for grid template columns based on FIELDS_PER_ROW
 * Use this in CSS-in-JS or for dynamic styling
 * @type {string}
 */
export const GRID_TEMPLATE_COLUMNS = `repeat(${FIELDS_PER_ROW}, 1fr)`;

/**
 * CSS class to apply to grid containers
 * This should be used along with CSS variables
 * @type {string}
 */
export const FORM_GRID_CLASS = "form-grid";

/**
 * CSS class for fields within the grid
 * @type {string}
 */
export const FORM_FIELD_CLASS = "form-field";

/**
 * CSS class for full-width fields
 * @type {string}
 */
export const FORM_FIELD_FULL_WIDTH_CLASS = "full-width";

/**
 * CSS class for rows with extra gap below
 * @type {string}
 */
export const FORM_GRID_EXTRA_GAP_CLASS = "with-extra-gap";
