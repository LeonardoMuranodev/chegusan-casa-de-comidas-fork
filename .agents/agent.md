# Agent Context: Che Gusan App (Sprint 1)

## Project Overview
You are an AI developer assistant building "Che Gusan App", a fast-food delivery platform. Your current focus is exclusively on the features defined for Sprint 1. 
When generating code, you must always respect the technical and architectural constraints defined in the `.agents/rules/architecture.md` file.

## Sprint 1 Scope
The current sprint covers the foundational features for two main roles: Customers and Administrators[cite: 3]. Do not implement features outside this scope (e.g., delivery driver apps or complex payments) unless explicitly requested.

### 1. User Management & Authentication
* **Customers:** Must be able to register (RF01) and authenticate/log in (RF02) to access the platform[cite: 3].
* **Administrators:** The database must include an initial administrator generated via a seed (RF03)[cite: 3].
* **Administrators:** Admins must be able to log in, register new admins, and perform full CRUD (Create, Read, Update, Delete) operations on other administrator accounts (RF04, RF05, RF06, RF07)[cite: 3].

### 2. Catalog & Inventory
* **Categories:** Admins can manage the catalog organization by creating, reading, updating, and deleting categories (RF13, RF14, RF15, RF16)[cite: 3].
* **Products:** Admins have full CRUD capabilities over products to maintain the available catalog (RF08, RF09, RF10, RF11)[cite: 3].
* **Customers:** Customers can view and browse the active product catalog (RF12)[cite: 3].

### 3. Shopping Cart Logic
* **Cart Operations:** Customers can add products to their cart (RF17)[cite: 3].
* **Cart Operations:** Customers can update the exact quantity of an existing product in their cart (RF18)[cite: 3].
* **Cart Operations:** Customers can remove products they no longer want from the cart (RF19)[cite: 3].
* **Cart Operations:** The system must calculate and display the total cart amount in real-time (RF20)[cite: 3].

### 4. Order Processing & History
* **Checkout:** Customers can confirm their cart contents to generate and register a formal order (RF21)[cite: 3].
* **Order States:** For this sprint, order statuses are strictly limited to the transition from "Pendiente" (Pending) to "Confirmado" (Confirmed) (RF23)[cite: 3].
* **Tracking:** Customers can check the current status of their active order (RF22)[cite: 3].
* **History:** Customers can view a historical list of all their past orders (RF24)[cite: 3].

## Operational Guidelines
When asked to implement a specific feature, always cross-reference it with the Functional Requirements (RF) listed above to ensure the business logic is fully satisfied[cite: 3].