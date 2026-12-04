import { components } from "@cryptlex/web-api-types/production";
type LicenseMeterAttributeRequestModel =
  components["schemas"]["LicenseMeterAttributeRequestModel"];

export function getCustomAttributes(item: any) {
  const customAttributes = item.attributes;
  const productId = customAttributes?.cryptlex_product_id;
  const licenseTemplateId = customAttributes?.cryptlex_license_template_id;
  const entitlementSetId: string | undefined =
    customAttributes?.cryptlex_entitlement_set_id || undefined;
  const subscriptionInterval =
    customAttributes?.cryptlex_license_subscription_interval;
  const maxAllowedReleaseVersion =
    customAttributes?.cryptlex_max_allowed_release_version;
  const mappingsQuantity = customAttributes?.cryptlex_mappings_quantity;
  const isBundle = customAttributes?.cryptlex_is_bundle === "true";
  const meterAttributes = parseMeterAttributes(
    customAttributes?.[METER_ATTRIBUTES_KEY],
    item.product
  );
  if ((productId && licenseTemplateId) || isBundle) {
    return {
      productId,
      licenseTemplateId,
      entitlementSetId,
      subscriptionInterval,
      maxAllowedReleaseVersion,
      mappingsQuantity,
      meterAttributes,
      isBundle,
    };
  }
  throw new Error(
    `Attribute type does not conform to the required type for custom attribute of product: ${item.product} `
  );
}

function isMeterAttribute(
  meter: unknown
): meter is LicenseMeterAttributeRequestModel {
  return (
    typeof meter === "object" &&
    meter !== null &&
    !Array.isArray(meter) &&
    "name" in meter &&
    typeof meter.name === "string" &&
    meter.name.trim() !== "" &&
    "allowedUses" in meter &&
    typeof meter.allowedUses === "number" &&
    Number.isSafeInteger(meter.allowedUses) &&
    meter.allowedUses >= -1 &&
    (!("floating" in meter) ||
      meter.floating === undefined ||
      meter.floating === null ||
      typeof meter.floating === "boolean")
  );
}

/**
 * Parses the cryptlex_meter_attributes custom attribute, a JSON array such as
 * [{"name":"Import","allowedUses":1,"floating":false}].
 * name and allowedUses (-1 for unlimited) are required; floating is optional and defaults to false.
 * Meters are always visible to activations for now.
 */
function parseMeterAttributes(
  value: unknown,
  product: string
): LicenseMeterAttributeRequestModel[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  const invalid = (reason: string) =>
    new Error(
      `Invalid ${METER_ATTRIBUTES_KEY} custom attribute of product: ${product}. ${reason}`
    );
  if (typeof value !== "string") {
    throw invalid("Value must be a JSON array string.");
  }
  if (value.trim() === "") {
    return undefined;
  }
  let meters: unknown;
  try {
    meters = JSON.parse(value);
  } catch {
    throw invalid("Value must be valid JSON.");
  }
  if (!Array.isArray(meters)) {
    throw invalid("Value must be a JSON array.");
  }
  return meters.map((meter, index) => {
    if (!isMeterAttribute(meter)) {
      throw invalid(
        `Meter attribute at index ${index} must have a non-empty name, allowedUses as a whole number (-1 for unlimited) and optional floating as true or false.`
      );
    }
    return {
      name: meter.name.trim(),
      allowedUses: meter.allowedUses,
      floating: meter.floating ?? false,
      viewPermissions: ["activation"],
    };
  });
}

export const METER_ATTRIBUTES_KEY = "cryptlex_meter_attributes";
export const SUBSCRIPTION_ID_METADATA_KEY = "fastspring_subscription_id";
export const ORDER_ID_METADATA_KEY = "fastspring_order_id";
export const DRIVER_METADATA_KEY = "fastspring_driver";
export const QUANTITY_MAPPING_MODE_LICENSE_COUNT = "total_licenses";
export const QUANTITY_MAPPING_MODE_ALLOWED_ACTIVATIONS = "allowed_activations";
