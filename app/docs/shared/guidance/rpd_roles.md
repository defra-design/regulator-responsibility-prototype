# RPD roles and permissions

<!-- date: 2026-10-21 -->

<!-- description: Which user roles in RPD can do what, for producers and regulators. -->

This document serves as a live tracker for the mapping of user roles to permissions within RPD. The aim is for this document to be kept up to date in line with business requirements as features and roles are delivered.

## Role types

| Role | Type | Description |
|---|---|---|
| Approved user | Service role | Can submit data and manage delegated users on behalf of an organisation |
| Delegated user | Service role | Can submit data on behalf of an organisation |
| Admin user | Organisation role | Can manage users and organisation accounts |
| Basic user | Service role | Can upload data but cannot submit |
| Regulator admin user | Regulator | Can approve/reject data and manage regulator users |
| Regulator basic user | Regulator | Can approve/reject data |

## Permissions matrix

| Capability | Approved user | Delegated user | Admin user | Basic user | Regulator admin | Regulator basic |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| Invite new basic users to join existing organisation | ✅ | ✅ | ✅ | | | |
| Invite new admin users to join existing organisation | ✅ | ✅ | ✅ | | | |
| Invite a new delegated user to join existing organisation | ✅ | | | | | |
| Invite a new admin user to a newly created organisation | ✅ | | | | | |
| Nominate a new delegated user for existing organisation | ✅ | | | | | |
| Approve or reject an approved user to represent an organisation | | | | | ✅ | ✅ |
| Approve or reject a delegated user to represent an organisation | | | | | ✅ | ✅ |
| Withdraw an existing delegated user | ✅ | | | | | |
| Remove a basic user | ✅ | ✅ | ✅ | | | |
| Select or de-select a compliance scheme | ✅ | ✅ | | | | |
| Remove admin user (other than self) | ✅ | ✅ | ✅ | | | |
| Manage organisation account(s) for user | ✅ | ✅ | ✅ | | | |
| Upload data for registering producer/CS | ✅ | ✅ | ✅ | ✅ | | |
| Submit data for registering producers/CS | ✅ | ✅ | | | | |
| Approve/reject registration data | | | | | ✅ | ✅ |
| Upload PoM data | ✅ | ✅ | ✅ | ✅ | | |
| Submit PoM data | ✅ | ✅ | | | | |
| Approve/reject PoM data | | | | | ✅ | ✅ |
| Forgot own username/password | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Invite regulator user to existing regulator organisation | | | | | ✅ | |
