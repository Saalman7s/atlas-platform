# پیوست فنی انتقال میزبان | دفتر تطبیق

[بازگشت به طرح](MIZBAN_PORTING_PLAN.md) · پیوست نهایی نسخهٔ ۱٫۰، ۱۷ دسامبر ۲۰۲۶ · مبنای کد `4e8d86f3c` و هسته `e6f679b`

## ۱. مسیرهای HTTP

ستون‌ها به‌ترتیب از `apps/mizban/app/api`، `apps/roshdaneh/app/api/hosting` و `apps/roshdaneh/app/api/mizban` استخراج شده‌اند. مسیر سمت راست هر پیشوند همان مقدار ستون اول است. هر سطر یک فایل `route.ts` در هر درخت دارای مقدار است. خط تیره یعنی فایل مستقیم یافت نشد. تطابق فعل به‌تنهایی برابری بدنه، نقش، کد پاسخ یا رفتار را ثابت نمی‌کند. ستون آخر کار لازم در مقصد را نشان می‌دهد. سیاست هر خانواده در طرح اصلی آمده است.

شمار فایل / فعل مستقل در هر درخت به ترتیب برابر است با 73 / 93، 75 / 95، 79 / 101 .

| پسوند | مستقل | hosting | mizban قدیمی | اقدام |
|---|---|---|---|---|
| `auth/[...nextauth]` | `GET,POST` | — | — | جایگزینی با نشست رشدانه |
| `context` | — | `GET` | — | نگاشت سازمان و مجوز |
| `dashboard/persons` | `GET` | `GET` | `GET` | تطبیق قرارداد |
| `dashboard/stats` | `GET` | `GET` | `GET` | تطبیق قرارداد |
| `dashboard/stats/meal-counts-by-day` | `GET` | `GET` | `GET` | تطبیق قرارداد |
| `dashboard/stats/planned-attendance` | `GET` | `GET` | `GET` | تطبیق قرارداد |
| `deposits` | `GET,POST` | `GET,POST` | `GET,POST` | بازبینی تراکنش و تکرار |
| `deposits/[id]/return` | `POST` | `POST` | `POST` | بازبینی تراکنش و تکرار |
| `deposits/persons/search` | `GET` | `GET` | `GET` | تطبیق قرارداد |
| `events` | `GET,POST` | `GET,POST` | `GET,POST` | تطبیق قرارداد |
| `events/[id]` | `GET,PATCH` | `GET,PATCH` | `GET,PATCH` | بازبینی تراکنش و تکرار |
| `events/[id]/activate` | `POST` | `POST` | `POST` | بازبینی تراکنش و تکرار |
| `events/[id]/close` | `POST` | `POST` | `POST` | بازبینی تراکنش و تکرار |
| `events/[id]/issues` | `GET,POST` | `GET,POST` | `GET,POST` | بازبینی تراکنش و تکرار |
| `events/[id]/issues/[issueId]` | `DELETE,PATCH` | `DELETE,PATCH` | `DELETE,PATCH` | بازبینی تراکنش و تکرار |
| `events/active` | `GET` | `GET` | `GET` | تطبیق قرارداد |
| `gate` | — | — | `GET,POST` | پل سازگاری و سپس بازنشستگی |
| `gate/entries` | `GET,POST` | `GET,POST` | `GET,POST` | بازبینی تراکنش و تکرار |
| `gate/exits` | `POST` | `POST` | `POST` | بازبینی تراکنش و تکرار |
| `gate/scan` | `POST` | `POST` | `POST` | بازبینی تراکنش و تکرار |
| `guests` | — | — | `GET` | پل سازگاری و سپس بازنشستگی |
| `issues` | `GET` | `GET` | `GET` | تطبیق قرارداد |
| `khadem-departments` | `GET,POST` | `GET,POST` | `GET,POST` | تطبیق قرارداد |
| `khadem-departments/[id]` | `PATCH` | `PATCH` | `PATCH` | تطبیق قرارداد |
| `khadem-departments/[id]/supervisor` | `PATCH` | `PATCH` | `PATCH` | تطبیق قرارداد |
| `khadem-departments/[id]/supervisor-candidates` | `GET` | `GET` | `GET` | تطبیق قرارداد |
| `khadem-departments/flat` | `GET` | `GET` | `GET` | تطبیق قرارداد |
| `khadems` | `GET,POST` | `GET,POST` | `GET,POST` | تطبیق قرارداد |
| `khadems/[id]` | `PATCH` | `PATCH` | `PATCH` | تطبیق قرارداد |
| `khadems/[id]/attendance` | `GET` | `GET` | `GET` | تطبیق قرارداد |
| `khadems/[id]/card` | `POST` | `POST` | `POST` | تطبیق قرارداد |
| `khadems/[id]/exit` | `POST` | `POST` | `POST` | تطبیق قرارداد |
| `khadems/stats` | `GET` | `GET` | `GET` | تطبیق قرارداد |
| `memberships` | — | `GET,POST` | — | نگاشت سازمان و مجوز |
| `memberships/[membershipId]` | — | `PATCH` | — | نگاشت سازمان و مجوز |
| `overview` | — | — | `GET` | پل سازگاری و سپس بازنشستگی |
| `public/register/[tenantSlug]` | `PATCH,POST` | `PATCH,POST` | `PATCH,POST` | بازطراحی اثبات مالکیت |
| `public/register/[tenantSlug]/lookup` | `POST` | `POST` | `POST` | بازطراحی اثبات مالکیت |
| `public/survey/[tenantSlug]` | `POST` | `POST` | `POST` | بازطراحی اثبات مالکیت |
| `public/survey/[tenantSlug]/lookup` | `POST` | `POST` | `POST` | بازطراحی اثبات مالکیت |
| `reception` | — | — | `GET,PATCH` | پل سازگاری و سپس بازنشستگی |
| `reception/groups` | `POST` | `POST` | `POST` | بازبینی تراکنش و تکرار |
| `reception/groups/[id]/admit` | `PATCH` | `PATCH` | `PATCH` | بازبینی تراکنش و تکرار |
| `reception/groups/[id]/assign-card` | `POST` | `POST` | `POST` | بازبینی تراکنش و تکرار |
| `reception/groups/[id]/deposits` | `GET` | `GET` | `GET` | تطبیق قرارداد |
| `reception/groups/[id]/exit` | `PATCH` | `PATCH` | `PATCH` | بازبینی تراکنش و تکرار |
| `reception/groups/[id]/exit-members` | `PATCH` | `PATCH` | `PATCH` | بازبینی تراکنش و تکرار |
| `reception/groups/[id]/members` | `POST` | `POST` | `POST` | بازبینی تراکنش و تکرار |
| `reception/groups/[id]/registration-status` | `PATCH` | `PATCH` | `PATCH` | بازبینی تراکنش و تکرار |
| `reception/groups/[id]/schedule` | `PATCH` | `PATCH` | `PATCH` | بازبینی تراکنش و تکرار |
| `reception/groups/[id]/vehicles` | `POST` | `POST` | `POST` | بازبینی تراکنش و تکرار |
| `reception/lookup` | `POST` | `POST` | `POST` | بازبینی تراکنش و تکرار |
| `reception/persons/[id]` | `DELETE,PATCH` | `DELETE,PATCH` | `DELETE,PATCH` | بازبینی تراکنش و تکرار |
| `reception/persons/[id]/assign-card` | `POST` | `POST` | `POST` | بازبینی تراکنش و تکرار |
| `reception/persons/[id]/cancel` | `PATCH` | `PATCH` | `PATCH` | بازبینی تراکنش و تکرار |
| `reception/persons/[id]/cards/lost` | `POST` | `POST` | `POST` | بازبینی تراکنش و تکرار |
| `reception/persons/[id]/deposits` | `GET` | `GET` | `GET` | تطبیق قرارداد |
| `reception/persons/[id]/exit` | `PATCH` | `PATCH` | `PATCH` | بازبینی تراکنش و تکرار |
| `reception/persons/[id]/photo` | `DELETE,GET,POST` | `DELETE,GET,POST` | `DELETE,GET,POST` | انتقال اتصال فایل |
| `reception/vehicles/[id]` | `DELETE` | `DELETE` | `DELETE` | بازبینی تراکنش و تکرار |
| `register` | — | — | `GET,POST` | پل سازگاری و سپس بازنشستگی |
| `reports` | — | — | `GET` | پل سازگاری و سپس بازنشستگی |
| `reports/[eventId]` | `GET` | `GET` | `GET` | تطبیق قرارداد |
| `reports/[eventId]/export/groups` | `GET` | `GET` | `GET` | تفکیک خروجی حساس |
| `reports/[eventId]/export/phones` | `GET` | `GET` | `GET` | تفکیک خروجی حساس |
| `reports/[eventId]/sections` | `PATCH` | `PATCH` | `PATCH` | تطبیق قرارداد |
| `settings` | `GET,PATCH` | `GET,PATCH` | `GET,PATCH` | تطبیق قرارداد |
| `settings/sms` | `PATCH` | `PATCH` | `PATCH` | تطبیق قرارداد |
| `settings/survey` | `PATCH` | `PATCH` | `PATCH` | تطبیق قرارداد |
| `sms/campaigns` | `GET,POST` | `GET,POST` | `GET,POST` | تطبیق قرارداد |
| `sms/campaigns/[id]/funnel` | `GET` | `GET` | `GET` | تطبیق قرارداد |
| `sms/test` | `POST` | `POST` | `POST` | تطبیق قرارداد |
| `survey` | — | — | `GET` | پل سازگاری و سپس بازنشستگی |
| `survey/export` | `GET` | `GET` | `GET` | تفکیک خروجی حساس |
| `survey/results` | `GET` | `GET` | `GET` | تطبیق قرارداد |
| `survey/topics` | `GET,POST` | `GET,POST` | `GET,POST` | تطبیق قرارداد |
| `survey/topics/[id]` | `DELETE,PATCH` | `DELETE,PATCH` | `DELETE,PATCH` | تطبیق قرارداد |
| `tenants` | `GET,POST` | `GET,POST` | `GET,POST` | نگاشت سازمان و مجوز |
| `tenants/[id]` | `PATCH` | `PATCH` | `PATCH` | نگاشت سازمان و مجوز |
| `tenants/[id]/users` | `GET` | `GET` | `GET` | نگاشت سازمان و مجوز |
| `users` | `GET,POST` | `GET,POST` | `GET,POST` | نگاشت سازمان و مجوز |
| `users/[id]` | `DELETE,PATCH` | `DELETE,PATCH` | `DELETE,PATCH` | نگاشت سازمان و مجوز |
| `vehicles` | `GET` | `GET` | `GET` | تطبیق قرارداد |

بیرون از جدول، `GET /l/[code]` در مستقل با `GET /hosting/l/[code]` در رشدانه متناظر است. `GET /api/files/[fileId]` مشترک است. نشست از مسیر موجود NextAuth رشدانه می‌آید. هیچ‌یک از این‌ها با تغییر سادهٔ پیشوند جایگزین نمی‌شوند.

## ۲. صفحه‌ها

مسیرها نسبت به ریشهٔ هر اپ، بدون حذف فایل‌های هدایت و catch-all ثبت شده‌اند. نگاشت UI با اسامی مشابه به معنای انتقال داده نیست.

### مستقل (22)

`/`، `/dashboard/deposits/[id]/print`، `/dashboard/deposits`، `/dashboard/events`، `/dashboard/gate`، `/dashboard/guests/groups/[id]`، `/dashboard/guests`، `/dashboard/khadem-departments`، `/dashboard/khadems`، `/dashboard/overview`، `/dashboard/reception`، `/dashboard/reports/[eventId]`، `/dashboard/reports`، `/dashboard/settings`، `/dashboard/survey`، `/dashboard/tenants`، `/dashboard/users`، `/dashboard/vehicles`، `/dashboard`، `/login`، `/register/[tenantSlug]`، `/survey/[tenantSlug]`

### عملیاتی (19)

`/dashboard/hosting/deposits/[id]/print`، `/dashboard/hosting/deposits`، `/dashboard/hosting/events`، `/dashboard/hosting/gate`، `/dashboard/hosting/guests/groups/[id]`، `/dashboard/hosting/guests`، `/dashboard/hosting/khadem-departments`، `/dashboard/hosting/khadems`، `/dashboard/hosting/no-access`، `/dashboard/hosting/overview`، `/dashboard/hosting/reception`، `/dashboard/hosting/reports/[eventId]`، `/dashboard/hosting/reports`، `/dashboard/hosting/settings`، `/dashboard/hosting/survey`، `/dashboard/hosting/tenants`، `/dashboard/hosting/users`، `/dashboard/hosting/vehicles`، `/dashboard/hosting`

### پوستهٔ قدیمی (19)

`/dashboard/roshdaneh/mizban/deposits/[id]/print`، `/dashboard/roshdaneh/mizban/deposits`، `/dashboard/roshdaneh/mizban/events`، `/dashboard/roshdaneh/mizban/gate`، `/dashboard/roshdaneh/mizban/guests/groups/[id]`، `/dashboard/roshdaneh/mizban/guests`، `/dashboard/roshdaneh/mizban/khadem-departments`، `/dashboard/roshdaneh/mizban/khadems`، `/dashboard/roshdaneh/mizban/overview`، `/dashboard/roshdaneh/mizban/reception`، `/dashboard/roshdaneh/mizban/register`، `/dashboard/roshdaneh/mizban/reports/[eventId]`، `/dashboard/roshdaneh/mizban/reports`، `/dashboard/roshdaneh/mizban/settings`، `/dashboard/roshdaneh/mizban/survey`، `/dashboard/roshdaneh/mizban/tenants`، `/dashboard/roshdaneh/mizban/users`، `/dashboard/roshdaneh/mizban/vehicles`، `/dashboard/roshdaneh/mizban`

### عمومی رشدانه (2)

`/hosting/register/[tenantSlug]`، `/hosting/survey/[tenantSlug]`

در مبنای دسکتاپ redirectهای `next.config.ts` پیش از صفحات قدیمی اعمال می‌شوند. در شاخهٔ فرانت `67d06da34` درخت دوم حذف شده است. مسیر مدیریت عضویت `/dashboard/members`، صفحات احراز هویت و پوستهٔ اصلی از وابستگی‌های مشترک‌اند.

## ۳. سرویس‌ها

ستون عملیات، توابع نام‌دار export شده از سرویس بنیاد در `apps/roshdaneh/bonyad/lib/hosting/services` است. دو درخت دیگر `apps/mizban/lib/services` و `apps/roshdaneh/lib/services` هستند. مقایسهٔ نام و متن برای یافتن محل بازبینی است. تفاوت import نیز باعث تفاوت متن می‌شود.

| فایل ts | توابع مقصد | فقط در مستقل در قیاس با مقصد | فقط در مسیر قدیمی در قیاس با مقصد | متن یکسان با مقصد |
|---|---|---|---|---|
| `card-service.ts` | `assignCardsForGroup, assignManualCard, issueKhademCard, reassignLostCard` | — | — | — |
| `deposit-service.ts` | `createDeposit, createIdDocDeposit, getDepositWithItems, getDepositsByPersonIds, getStoredDepositsByPersonIds, listDeposits, returnDeposit, returnDepositsForPersons` | — | — | — |
| `entry-service.ts` | `isEntrySortField, listEntries, registerEntry, registerFullExitFromGate, registerTemporaryExit, scanCard` | — | — | — |
| `event-service.ts` | `activateEvent, closeEvent, createEvent, getActiveEvent, getEventOrThrow, listEvents, updateEvent` | — | — | — |
| `group-service.ts` | `addMemberToGroup, admitGroup, cancelPerson, createGroupWithSupervisor, deleteGroupCompletely, deletePerson, exitGroup, exitGroupMembers, exitPerson, findGroupByNationalCode, findLatestPersonAcrossEvents, findPersonByNationalCode, getGroupDetail, getGroupOrThrow, updateGroupRegistrationStatus, updateGroupSchedule, updatePerson, updateRegisteredGroup` | — | — | — |
| `issue-service.ts` | `createIssue, deleteIssue, listIssues, listIssuesAcrossEvents, updateIssue` | — | — | — |
| `khadem-department-service.ts` | `createDepartment, listActiveDepartmentsFlat, listDepartmentsTree, listSupervisorCandidates, setDepartmentSupervisor, updateDepartment` | — | — | — |
| `khadem-service.ts` | `createKhadem, getKhademAttendanceByDay, getKhademOrThrow, getKhademStats, isKhademSortField, listKhadems, updateKhadem` | — | — | — |
| `link-service.ts` | `getCampaignFunnel, listCampaigns, recordLinkEvent, resolveShortLink` | — | — | — |
| `meal-service.ts` | `eachDay, getMealWindows, getMissedMeals, isGroupPresentForMeal, parseHHMM, willMissAnyMeal` | — | — | — |
| `person-service.ts` | `clearPersonPhoto, getPersonForPhotoView, getPersonOrThrow, searchPresentPersons, setPersonPhoto` | — | — | — |
| `report-export-service.ts` | `exportGroups, exportPhones, exportSurveyResponses` | — | — | — |
| `report-service.ts` | `getFinalReport, saveReportSections` | — | — | — |
| `settings-service.ts` | `getSettings, updateSettings, updateSmsSettings, updateSurveySettings` | — | — | — |
| `sms-service.ts` | `getTenantSmsProvider, sendOtp, sendTemplateSms` | — | — | — |
| `stats-service.ts` | `assertCapacityAvailable, getCapacityStatus, getEventStats, getMealCountsByDay, getPlannedAttendance, isPersonSortField, listPersons` | — | — | — |
| `survey-service.ts` | `createSurveyTopic, deleteSurveyTopic, ensureDefaultSurveyTopics, findEligiblePersonForSurvey, findExistingSurveyResponse, getSurveyResults, listActiveLeafTopics, listSurveyTopicsTree, resolveEventForSurvey, submitSurveyResponse, updateSurveyTopic` | — | — | — |
| `tenant-service.ts` | `createTenant, findTenantBySlug, getTenantOrThrow, listTenantUsers, listTenants, setTenantActive` | `findUserByUsername` | `findUserByUsername` | — |
| `user-service.ts` | `assertCanManageUser, createUser, deleteUser, findUserByUsername, getPrimaryAdminId, getUserOrThrow, listUsers, setUserActive, updateUserAccess, updateUserName, updateUserPassword` | — | — | — |
| `vehicle-service.ts` | `addVehicleToGroup, isVehicleSortField, removeVehicle, searchVehicles` | — | — | — |

## ۴. برگهٔ نگاشت Prisma

مبدأ `packages/core/database/prisma/mizban/schema.prisma` و مقصد `packages/core/database/prisma/bonyad-roshd/schema.prisma` هستند. برابری نوع اسمی، FK، معنای شناسه، مقدار پیش‌فرض، نوع فیزیکی، nullability واقعی یا کیفیت رکورد را تضمین نمی‌کند. این جدول شامل نام فیلدهای رابطه‌ای Prisma هم هست. در P2 باید ستون‌های فیزیکی و قیدها جداگانه با کاتالوگ بانک واقعی تطبیق یابند. نام مشترک مجوز کپی مستقیم نیست.

| مدل | نام‌های مشترک با نوع یکسان | فقط مبدأ | فقط مقصد یا سیاست |
|---|---|---|---|
| `Tenant` | `id, name, slug, venueType, city, active, createdAt, events, settings` | `users` | `organization, organizationId` |
| `TenantSettings` | `id, tenantId, venueName, logoUrl, defaultCardStart, defaultCardCount, defaultKhademCardStart, defaultKhademCardCount, enableDeposits, enableCharity, requireMobile, enableCameraScan, maleCapacity, femaleCapacity, defaultBreakfastStart, defaultBreakfastEnd, defaultLunchStart, defaultLunchEnd, defaultDinnerStart, defaultDinnerEnd, publicBaseUrl, smsProvider, smsApiKey, smsLineNumber, smsTemplates` | — | — |
| `User` | `id, role, createdAt` | `active, fullName, modules, passwordHash, tenant, tenantId, username` | فقط نگاشت هویت، بدون انتقال رمز یا مجوز |
| `Event` | `id, tenantId, name, slug, startDate, startSlot, endDate, endSlot, cardStart, cardEnd, khademCardStart, khademCardEnd, status, createdAt, breakfastStart, breakfastEnd, lunchStart, lunchEnd, dinnerStart, dinnerEnd, closedAt, reportSections, tenant, groups, persons, cards, entries, deposits, vehicles, surveyTopics, surveyResponses, issues, shortLinks, smsCampaigns` | — | — |
| `Group` | `id, tenantId, eventId, code, supervisorId, note, createdById, createdAt, entryDate, entrySlot, exitDate, exitSlot, event, supervisor, members, vehicles` | — | — |
| `Person` | `id, tenantId, eventId, groupId, firstName, lastName, nationalCode, gender, ageGroup, relationToSupervisor, mobile, province, city, address, idDocType, photoUrl, isSupervisor, status, exitedAt, cancelledAt, presenceStatus, expectedReturnAt, createdById, createdAt, personType, isMinor, khademDepartmentId, event, group, supervisorOf, khademDepartment, supervisorOfDepartment, card, entries, surveyResponses` | — | `photoKey` |
| `KhademDepartment` | `id, tenantId, parentId, name, supervisorId, active, createdAt, parent, children, supervisor, khadems` | — | — |
| `Vehicle` | `id, tenantId, eventId, groupId, type, carLeftDigits, carLetter, carRightDigits, carRegionCode, motoTopDigits, motoBottomDigits, note, createdById, createdAt, event, group` | — | — |
| `Card` | `id, tenantId, eventId, number, status, personId, assignedAt, returnedAt, event, person, entries` | — | — |
| `EntryLog` | `id, tenantId, eventId, cardId, cardNumber, personId, enteredAt, operatorId, direction, exitType, expectedReturnAt, event, card, person` | — | — |
| `Deposit` | `id, tenantId, eventId, receiptNumber, depositorName, depositorNc, cardNumber, personId, phone, status, storedAt, storedById, returnedAt, returnedById, note, event, items` | — | — |
| `DepositItem` | `id, depositId, title, quantity, note, deposit` | — | — |
| `SurveyTopic` | `id, tenantId, eventId, parentId, title, order, active, parent, children, answers, event` | — | — |
| `SurveyResponse` | `id, tenantId, eventId, personId, overallScore, npsScore, wouldReturn, howHeard, comment, refCode, submittedAt, event, person, answers` | — | — |
| `SurveyAnswer` | `id, responseId, topicId, score, response, topic` | — | — |
| `SmsCampaign` | `id, tenantId, eventId, kind, totalCount, sentCount, failedCount, createdById, createdAt, event, links` | — | — |
| `ShortLink` | `id, tenantId, eventId, campaignId, personId, kind, code, createdAt, event, campaign, events` | — | — |
| `LinkEvent` | `id, tenantId, eventId, linkId, kind, type, meta, at, link` | — | — |
| `EventIssue` | `id, tenantId, eventId, category, severity, status, title, description, createdById, createdAt, resolvedAt, event` | — | — |

## ۵. برگهٔ کنترل پایلوت و برگشت

طبق Q8، پیش از شروع پایلوت تک‌دوره‌ای تمام حدود زیر باید تأیید شوند. برای هر مجموعه و هر نصب، یک نسخهٔ خالی زیر در محل امن عملیات تکمیل شود. اطلاعات واقعی اشخاص، مقادیر کلید و نسخهٔ بکاپ وارد گیت نشوند.

| مدرک | مقدار لازم | وضعیت |
|---|---|---|
| Q8، پایلوت و بار | نام مستعار محل و دوره، تعداد مهمان، تعداد گیت، اسکن اوج در دقیقه، حد تأخیر و خطا | باز، پیش از پایلوت |
| Q8، تداوم خدمت | توقف مجاز، RPO، RTO، زمان اثر لغو اختیار و سقف تفویض | باز، پیش از پایلوت |
| Q8، نگهداری | مهلت نگهداری عکس، سوابق، ممیزی، گزارش و لینک‌های قدیمی، مالک و تاریخ تأیید | باز، پیش از پایلوت |
| اختیار و مرز | مالک، شناسهٔ نصب و سازمان مستعار، دوره‌ها، مقصد، زمان و مسئول توقف | باز |
| وضعیت قبل | نسخهٔ کد و schema، نگاشت مجوز، نویسنده‌ها، صف و آخرین نشانگر ثبت | باز |
| شمارش | برای هر مدل، به تفکیک دوره، مبدأ، جدید، منطبق، تعارض، مستثنا با دلیل و اختلاف | باز |
| روابط | تعداد FK گمشده، مالکیت متناقض، مدیر یا عامل حل‌نشده، چرخهٔ درخت و چند دورهٔ فعال | باز |
| فایل | تعداد و مجموع حجم، SHA-256، ناسازگاری اتصال، نتیجهٔ خواندن مجاز و غیرمجاز | باز |
| بازیابی | شناسهٔ نسخهٔ بکاپ، بازیابی مستقل بانک و اشیا، زمان و نقطهٔ بازیابی واقعی، آزمون مجدد | باز |
| برش | نتیجهٔ مقایسهٔ سایه، مجوز مالک، قفل مبدأ، زمان اولین نوشتن مقصد و آخرین رویداد مصرف‌شده | باز |
| برگشت | علت، زمان توقف، تغییرات معکوس یا اصلاح رو به جلو، تطبیق خروج و امانت، پیام‌های ارسال‌شده، مالک پذیرش | باز |
| تصمیم | ادامه، توقف یا بازگشت با نام مسئول و تاریخ و پیوند مدرک مجاز | باز |
