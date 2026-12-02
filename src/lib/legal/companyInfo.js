/**
 * Legal entity and grievance details shown on every legal page.
 * Keep this the single source: the Terms, Privacy, Refund, Payment and Operator pages all read it.
 *
 * Indian e-commerce and IT rules require the legal name, registered address, customer-care
 * contact and a named Grievance Officer to be displayed. Fill every field before going live.
 */
export const COMPANY = {
  brand: "MyGroupTrip",
  legalName: "Mahendra Nevora Technologies Private Limited",
  cin: "U79120KA2026PTC228932",
  gstin: "29AAVCM5830C1Z5",
  registeredOffice: "", // full registered office address as filed with the Registrar of Companies
  website: "https://www.mygrouptrip.in",
  supportEmail: "support@mygrouptrip.in",
  courtsCity: "Bengaluru, Karnataka",
};

export const GRIEVANCE_OFFICER = {
  name: "",
  designation: "",
  email: "support@mygrouptrip.in",
};

export const LEGAL_LAST_UPDATED = "November 2026";
