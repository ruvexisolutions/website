# RUVEXI Website — Screen & Route Matrix

| Route | Component | Role / Access | Desktop (`1440x900`) | Mobile (`390x844`) |
|---|---|---|---|---|
| `/` | `LandingPage` | Public | Verified (`overflow=False`) | Verified (`overflow=False`) |
| `/login` | `LoginPage` | Public | Verified (`overflow=False`) | Verified (`overflow=False`) |
| `/signup` | `SignupPage` | Public | Verified (`overflow=False`) | Responsive Tailwind |
| `/book` | `BookPage` | Public | Verified (`overflow=False`) | Responsive Tailwind |
| `/overview`, `/dashboard`, `/owner` | `DemoShell` -> `OverviewView` | Owner / Manager | Verified (`overflow=False`) | Verified (`overflow=False`) |
| `/front-desk` | `DemoShell` -> `FrontDeskView` | Owner / Manager / Receptionist | Verified (`overflow=False`) | Responsive |
| `/pos` | `DemoShell` -> `PosView` | Owner / Manager / Receptionist | Verified (`overflow=False`) | Responsive |
| `/appointments`, `/calendar` | `DemoShell` -> `CalendarView` | Owner / Manager / Receptionist | Verified (`overflow=False`) | Responsive |
| `/customers` | `DemoShell` -> `CustomersView` | Owner / Manager / Receptionist | Verified (`overflow=False`) | Responsive |
| `/staff` | `DemoShell` -> `StaffView` | Owner / Manager | Verified (`overflow=False`) | Responsive |
| `/services` | `DemoShell` -> `ServicesView` | Owner / Manager | Verified via `next build` | Responsive |
| `/inventory` | `DemoShell` -> `InventoryView` | Owner / Manager | Verified (`overflow=False`) | Responsive |
| `/reports` | `DemoShell` -> `ReportsView` | Owner / Manager | Verified (`overflow=False`) | Responsive |
| `/settings` | `DemoShell` -> `SettingsView` | Owner / Manager | Verified (`overflow=False`) | Responsive |
| `/subscription` | `DemoShell` -> `SubscriptionView` | Owner | Verified via `next build` | Responsive |
| `/whatsapp` | `DemoShell` -> `CrmFollowupsView` | Owner / Manager / Receptionist | Verified via `next build` | Responsive |
