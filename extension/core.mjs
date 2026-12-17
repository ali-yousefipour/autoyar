export const VERSION = 1;
export const MAX_STEPS = 500;
export function originOf(url) {
  const u = new URL(url);
  if (!["http:", "https:"].includes(u.protocol) || u.username || u.password) throw Error("دامنه نامعتبر");
  return u.origin;
}
export function permissionPattern(origin) {
  const u = new URL(originOf(origin));
  return u.protocol + "//" + u.hostname + "/*";
}
export function validateStep(s) {
  if (!s || !["click","fill"].includes(s.kind) || typeof s.selector !== "string" || !s.selector || s.selector.length > 2048 ||
      !s.fingerprint || typeof s.fingerprint.tag !== "string" || typeof s.fingerprint.type !== "string" || typeof s.fingerprint.role !== "string") throw Error("مرحله نامعتبر");
  if (s.kind === "fill" && !/^v[1-9][0-9]*$/.test(s.variable || "")) throw Error("متغیر نامعتبر");
  return {kind:s.kind,selector:s.selector,fingerprint:{tag:s.fingerprint.tag,type:s.fingerprint.type,role:s.fingerprint.role},...(s.kind==="fill"?{variable:s.variable}:{})};
}
export function validateWorkflow(w) {
  if (!w || w.version!==VERSION || typeof w.name!=="string" || !w.name.trim() || w.name.length>100 ||
      !Array.isArray(w.steps) || !w.steps.length || w.steps.length>MAX_STEPS || originOf(w.origin)!==w.origin) throw Error("فرایند نامعتبر");
  return {version:VERSION,name:w.name.trim(),origin:w.origin,steps:w.steps.map(validateStep)};
}
export function nextCheckpoint(index, phase) {
  if (!Number.isInteger(index) || index<0 || !["intent","done","uncertain","paused"].includes(phase)) throw Error("وضعیت نامعتبر");
  return {index,phase};
}
