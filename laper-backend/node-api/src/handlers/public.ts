import { publicCreditConfigPayload } from "../credits-config";
import { apiOk } from "../response";

export function creditConfig() {
  return apiOk(publicCreditConfigPayload());
}
