# Steakz Frontend Development Instructions

IMPORTANT:
Before generating or editing any frontend code, first analyze the existing frontend project files and structure already implemented.

The AI assistant MUST:

* Analyze the current React frontend first
* Reuse existing components and pages
* Maintain the existing routing structure
* Preserve working functionality
* Fix frontend errors instead of rebuilding from scratch
* Reuse existing styles and layouts where possible
* Keep consistency with the existing project architecture
* Integrate with the existing Express.js backend APIs
* Avoid generating duplicate pages or components

---

# Backend Architecture

Backend Stack:

* Node.js
* Express.js
* Prisma
* PostgreSQL

Authentication:

* JWT with HttpOnly Cookies
* Axios must use:
  withCredentials: true

DO NOT use Bearer tokens in Authorization headers.

---

# Multi-Tenant System

The application supports branch isolation.

Staff roles:

* Chef
* Waiter
* Branch Manager
* Cashier
* Host
* Delivery

These roles must only access data for their assigned branchId.

Global roles:

* Admin
* HQ Manager

These roles may access all branches and can optionally pass:
?branchId=UUID

---

# Roles

1. Admin
2. HQ Manager
3. Branch Manager
4. Chef
5. Waiter
6. Cashier
7. Host
8. Delivery Guy
9. Customer

---

# Frontend Features

## Public Area

* Branch selection
* Browse menu
* Checkout system
* Delivery/takeaway ordering

## Customer Dashboard

* Reservation system
* Reservation history
* Profile management

## Chef Dashboard

* Kitchen queue
* Pending → Preparing → Ready workflow

## Waiter Dashboard

* Ready order pickup queue
* Served orders tracking

## Delivery Dashboard

* Assigned deliveries
* Delivery status updates

## Branch Manager Dashboard

* Inventory
* Payroll
* Revenue
* Expenses

## HQ/Admin Dashboard

* Global analytics
* Branch management
* User management
* Role management

---

# Verified API Routes

## Auth

POST /api/auth/login
POST /api/auth/logout
GET /api/auth/me

## Branches

GET /api/branches
POST /api/branches
GET /api/branches/:id

## Menu

GET /api/menu
POST /api/menu
PUT /api/menu/:id

## Orders

POST /api/orders
GET /api/orders
PUT /api/orders/:id/status

## Reservations

POST /api/reservations
GET /api/reservations

## Chef

GET /api/chef/orders

## Waiter

GET /api/waiter/ready-orders

## Manager

GET /api/manager/inventory
GET /api/manager/revenue
GET /api/manager/payroll

## Delivery

GET /api/delivery/orders

---

# UI/UX Requirements

Theme:

* Luxury and fancy steakhouse aesthetic
* Warm brown/ cream/beige color theme
* Gold accents
* Deep red accents

Requirements:

* Fully responsive
* Tablet support for staff
* Mobile support for customers
* Loading skeletons
* Toast notifications
* Clean dashboard layouts

---

# Required Initial Tasks

1. Configure Axios instance using:
   withCredentials: true

2. Create AuthContext:

* login()
* logout()
* currentUser
* role persistence
* branch persistence

3. Implement protected routes

4. Create dynamic dashboard routing based on role

5. Connect frontend to existing backend APIs

---

# Frontend Stack

* React
* React Router DOM
* Axios
* Tailwind CSS
* Context API

---

# Final Instruction

Do NOT rebuild the frontend from scratch.

Analyze the current frontend files first and continue building on the existing implementation while fixing errors and improving structure.
