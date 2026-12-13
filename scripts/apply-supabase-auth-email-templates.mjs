import { readFile } from "node:fs/promises";
const projectRef=process.env.SUPABASE_PROJECT_REF||"izxzpkfofblhghcmmnau";
const accessToken=process.env.SUPABASE_ACCESS_TOKEN;
if(!accessToken)throw new Error("Missing SUPABASE_ACCESS_TOKEN. Add it as a GitHub Actions secret; never commit it.");
const base=new URL("../docs/email-templates/",import.meta.url),readTemplate=name=>readFile(new URL(name,base),"utf8");
const subject=(ar,en)=>`{{ if eq .Data.locale "ar" }}${ar}{{ else }}${en}{{ end }}`;
const map={
confirmation:["forsa-confirm-signup.html","mailer_subjects_confirmation","mailer_templates_confirmation_content","رمز التحقق من حساب فرصة","Your FORSA verification code"],
invite:["forsa-invite.html","mailer_subjects_invite","mailer_templates_invite_content","دعوتك للانضمام إلى فرصة","You’re invited to join FORSA"],
magic_link:["forsa-magic-link.html","mailer_subjects_magic_link","mailer_templates_magic_link_content","رمز تسجيل الدخول إلى فرصة","Your FORSA sign-in code"],
email_change:["forsa-change-email.html","mailer_subjects_email_change","mailer_templates_email_change_content","تأكيد البريد الإلكتروني الجديد","Confirm your new email address"],
recovery:["forsa-recovery.html","mailer_subjects_recovery","mailer_templates_recovery_content","إعادة تعيين كلمة المرور لحسابك في فرصة","Reset your FORSA password"],
reauthentication:["forsa-reauthentication.html","mailer_subjects_reauthentication","mailer_templates_reauthentication_content","رمز تأكيد هويتك في فرصة","Your FORSA identity verification code"],
password_changed_notification:["forsa-password-changed-notification.html","mailer_subjects_password_changed_notification","mailer_templates_password_changed_notification_content","تم تغيير كلمة المرور لحسابك في فرصة","Your FORSA password was changed"],
email_changed_notification:["forsa-email-changed-notification.html","mailer_subjects_email_changed_notification","mailer_templates_email_changed_notification_content","تم تغيير البريد الإلكتروني لحسابك في فرصة","Your FORSA email address was changed"],
phone_changed_notification:["forsa-phone-changed-notification.html","mailer_subjects_phone_changed_notification","mailer_templates_phone_changed_notification_content","تم تغيير رقم الهاتف لحسابك في فرصة","Your FORSA phone number was changed"],
identity_linked_notification:["forsa-identity-linked-notification.html","mailer_subjects_identity_linked_notification","mailer_templates_identity_linked_notification_content","تم ربط طريقة تسجيل دخول جديدة بحسابك","A sign-in method was linked to your FORSA account"],
identity_unlinked_notification:["forsa-identity-unlinked-notification.html","mailer_subjects_identity_unlinked_notification","mailer_templates_identity_unlinked_notification_content","تمت إزالة طريقة تسجيل دخول من حسابك","A sign-in method was removed from your FORSA account"],
mfa_factor_enrolled_notification:["forsa-mfa-factor-enrolled-notification.html","mailer_subjects_mfa_factor_enrolled_notification","mailer_templates_mfa_factor_enrolled_notification_content","تمت إضافة وسيلة تحقق جديدة لحسابك","A new verification method was added to FORSA"],
mfa_factor_unenrolled_notification:["forsa-mfa-factor-unenrolled-notification.html","mailer_subjects_mfa_factor_unenrolled_notification","mailer_templates_mfa_factor_unenrolled_notification_content","تمت إزالة وسيلة تحقق من حسابك","A verification method was removed from FORSA"]};
const payload={};
for(const [key,[file,subjectKey,contentKey,ar,en]] of Object.entries(map)){
payload[subjectKey]=subject(ar,en);payload[contentKey]=await readTemplate(file);
if(key.endsWith("_notification"))payload[({password_changed_notification:"mailer_notifications_password_changed_enabled",email_changed_notification:"mailer_notifications_email_changed_enabled",phone_changed_notification:"mailer_notifications_phone_changed_enabled",identity_linked_notification:"mailer_notifications_identity_linked_enabled",identity_unlinked_notification:"mailer_notifications_identity_unlinked_enabled",mfa_factor_enrolled_notification:"mailer_notifications_mfa_factor_enrolled_enabled",mfa_factor_unenrolled_notification:"mailer_notifications_mfa_factor_unenrolled_enabled"})[key]]=true;
}
const res=await fetch(`https://api.supabase.com/v1/projects/${projectRef}/config/auth`,{method:"PATCH",headers:{Authorization:`Bearer ${accessToken}`,"Content-Type":"application/json"},body:JSON.stringify(payload)});
const body=await res.text();if(!res.ok)throw new Error(`Supabase Auth update failed HTTP ${res.status}: ${body.slice(0,800)}`);
console.log("FORSA Auth templates and security notifications applied.");
