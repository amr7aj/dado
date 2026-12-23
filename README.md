# Dado | Legal office agenda prototype

An Arabic-oriented web application prototype for organizing legal-office work and case scheduling. The repository contains a Next.js/React and TypeScript implementation with Tailwind CSS and Radix UI components.

## Source structure

- `app/` — landing, signup and dashboard routes
- `components/` — reusable user-interface components
- `lib/` — application utilities
- `styles/` and `public/` — styles and static resources

## Local development

The project uses pnpm. Run:

```bash
pnpm install
pnpm dev
```

A production build can be attempted with `pnpm build`. This is a prototype repository; current deployment, authentication, and production data persistence are not guaranteed by this README.

## Portfolio

See [AMR7AJ's current personal portfolio](https://amr-7aj-abd-alaal.netlify.app/) for selected projects and their current presentations.

---

## دادو | نموذج أجندة مكتب محاماة

واجهة عربية لتنظيم أعمال المكتب ومواعيد القضايا. هذا المستودع نموذج تطوير، وليس إثباتاً لجاهزية نظام إنتاجي أو حماية بيانات العملاء.

## Security / الأمان

This legacy branch is a browser-local prototype, not a production legal-data system. Its simulated sign-in stores passwords in localStorage. Do not enter real credentials, client records, case files or payment data. The separate Mahdar review branches require a verified backend, access controls and migration review before use with real data. A successful framework build does not make the prototype’s authentication secure.

هذه النسخة التجريبية تحفظ البيانات وتسجيل الدخول محلياً في المتصفح، بما فيه كلمات المرور. لا تستخدم بيانات أو كلمات مرور حقيقية فيها.
