import { ModusWcTypography } from "@trimble-oss/moduswebcomponents-react";
import { Typography } from "../../../enums/typography";
import "./FormSectionHeader.css";

const FormSectionHeader = ({ number, name, description }) => (
  <div className="section-header">
    <ModusWcTypography
      size={Typography.SECTION_NUMBER.modusSize}
      weight="light"
      customClass="section-header-number"
    >
      {number}
    </ModusWcTypography>
    <div>
      <ModusWcTypography
        size={Typography.HEADLINE.modusSize}
        weight="normal"
        customClass="section-header-title"
      >
        {name}
      </ModusWcTypography>
      {description && (
        <ModusWcTypography
          size={Typography.SECTION_CAPTION.modusSize}
          weight="normal"
          customClass="section-header-description"
        >
          {description}
        </ModusWcTypography>
      )}
    </div>
  </div>
);

export default FormSectionHeader;
