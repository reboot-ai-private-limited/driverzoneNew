/**
 * The launch FAQ copy, as supplied by Driver Zone. Consumed only by `seedFaqs.ts`.
 *
 * Order matters: the apps render one list top to bottom, filtered by audience, so Customer entries
 * come first, then Driver, then the entries both apps share. Each app therefore reads as
 * "its own section, then the shared sections".
 *
 * Amounts and policies written here (fares, allowances, cancellation) are PROSE an admin can edit
 * later in the admin panel — nothing computes with them. The publication note in the source
 * document asks for the fare schedule, payment methods, cancellation charges, settlement process
 * and account deletion to be confirmed before going live; the script publishes everything, so edit
 * or unpublish from Settings → FAQs anything that is not yet true.
 */

export type FaqAudience = 'ALL' | 'CUSTOMER' | 'DRIVER';

export interface FaqSeedEntry {
  audience: FaqAudience;
  question: string;
  answer: string;
}

type Pair = readonly [question: string, answer: string];

function entries(audience: FaqAudience, pairs: readonly Pair[]): FaqSeedEntry[] {
  return pairs.map(([question, answer]) => ({ audience, question, answer }));
}

const SUPPORT_PHONE = '+91 8509299342';

const customer: Pair[] = [
  // A. About Driver Zone
  [
    'What is Driver Zone?',
    'Driver Zone is a professional driver-hiring service that helps customers hire drivers for their own vehicles for local travel, outstation trips, hill journeys and other driving requirements.',
  ],
  [
    'Do I need to own a car to use Driver Zone?',
    "Yes. Driver Zone provides drivers to operate customers' own vehicles. We do not provide rental cars through this service.",
  ],
  [
    'In which locations is Driver Zone available?',
    'Our primary operating area is Siliguri and surrounding locations. Service availability depends on the pickup location and driver availability.',
  ],
  [
    'What types of drivers can I book?',
    `You can request different driver categories, subject to availability:
- City drivers
- Hill-experienced drivers
- Long-tour drivers
- Dooars and forest-route experienced drivers
- Drivers experienced with automatic transmission vehicles`,
  ],
  [
    'Is Driver Zone available 24 hours?',
    'You can submit booking requests at any time, but confirmation depends on operational support and driver availability.',
  ],

  // B. Registration and Booking
  [
    'How can I register as a customer?',
    'Download the Driver Zone application, open it, enter your required details and complete the registration process.',
  ],
  [
    'How can I book a driver?',
    `1. Open the Driver Zone app.
2. Log in to your account.
3. Select Book a Driver.
4. Enter pickup and destination details.
5. Select your reporting date and time.
6. Choose the required service.
7. Submit your booking request.
8. Wait for booking confirmation and driver assignment.`,
  ],
  [
    'Can I book a driver in advance?',
    'Yes, you can submit an advance booking request. Confirmation depends on availability for your requested date and time.',
  ],
  [
    'Can I book a driver for an emergency?',
    'Yes. You can submit an urgent booking request. Driver assignment depends on nearby driver availability.',
  ],
  [
    'Can I book a driver for someone else?',
    'Yes, provided you enter the correct passenger and contact information and coordinate the booking.',
  ],
  [
    'Can I book a driver for another city?',
    'You can request an outstation booking. Availability and applicable charges depend on the route and trip requirements.',
  ],
  [
    'Can I change my booking after confirmation?',
    'Please contact Driver Zone support immediately. Changes to reporting time, pickup, destination or trip duration may affect driver availability and charges.',
  ],
  [
    'How do I know whether my booking is confirmed?',
    'Check the booking status in the application. A submitted request should not be treated as a confirmed booking until confirmation is received.',
  ],

  // C. Driver Assignment and Service
  [
    "How will I receive my driver's details?",
    'Once a driver is assigned, check your booking details in the application for the available driver information.',
  ],
  [
    'Can I select a particular driver?',
    'You may request a particular driver, but assignment depends on availability and operational approval.',
  ],
  [
    'Are your drivers experienced?',
    'Driver Zone works with registered drivers and assigns drivers according to the trip requirements and relevant experience.',
  ],
  [
    'Can I request a hill-experienced driver?',
    'Yes. Please select or mention the hill-driving requirement while booking so that an appropriate driver can be assigned.',
  ],
  [
    'What if my assigned driver does not arrive on time?',
    'Contact Driver Zone support immediately. Our team will check the situation and assist you.',
  ],
  [
    'Can I contact my assigned driver?',
    'Use the contact facility provided in your booking, where available. You can also contact Driver Zone support.',
  ],
  [
    'What happens if my assigned driver cancels?',
    'Driver Zone will check alternative driver availability and assist with reassignment wherever possible.',
  ],

  // D. Pricing and Charges
  [
    'How are driver charges calculated?',
    'Charges depend on the selected service, reporting duration, trip requirements, location, distance and other applicable conditions. Please check the fare displayed or confirmed for your booking.',
  ],
  [
    'What is the standard local booking rate?',
    'Our standard local tariff has included a 3-hour package of ₹399, with overtime at ₹99 per additional hour. Always confirm the latest applicable fare in the app before booking.',
  ],
  [
    'Is overtime chargeable?',
    'Yes. Additional charges apply when the actual service duration exceeds the booked duration.',
  ],
  [
    'Is there an additional charge for early-morning bookings?',
    'Additional charges may apply for reporting before 7:00 AM, depending on the applicable fare rules.',
  ],
  [
    'Will I pay extra if the reporting and release locations are different?',
    'Additional charges may apply depending on the distance, travel time and release location.',
  ],
  [
    'Are waiting charges applicable?',
    'Additional charges may apply depending on the waiting duration and agreed booking terms.',
  ],
  [
    'Are tolls, parking and other road expenses included?',
    'Unless specifically included in your confirmed fare, applicable tolls, parking and other trip-related expenses are payable separately by the customer.',
  ],
  [
    'Are hill trips more expensive?',
    'Hill trips may have different charges depending on the route, duration, distance and driver requirements.',
  ],
  [
    'Can the final fare differ from the estimated fare?',
    'Yes. Changes in trip duration, route, release location or additional services may affect the final amount. Any applicable changes should be communicated clearly.',
  ],

  // E. Payment and Cancellation
  [
    'How can I pay for my booking?',
    'Follow the payment instructions provided by Driver Zone during booking or after service completion.',
  ],
  [
    'Can I pay online?',
    'Use online payment only if the application or Driver Zone has provided an available online payment facility.',
  ],
  [
    'Can I pay after completing the trip?',
    'Please follow the payment terms confirmed for your particular booking.',
  ],
  [
    'Can I cancel my booking?',
    'You may request cancellation through the available app facility or contact customer support.',
  ],
  [
    'Are cancellation charges applicable?',
    'Cancellation charges, if applicable, depend on the cancellation policy and the stage of the booking. Check the terms displayed before confirming.',
  ],
  [
    'What if I have already paid but my booking is cancelled?',
    'Contact Driver Zone support with your booking ID and payment details for verification and assistance.',
  ],

  // F. Safety and Customer Support
  [
    'What should I check before the driver starts driving?',
    "Check the vehicle's general condition, documents, fuel level and any existing damage. Make sure the driver understands your trip requirements.",
  ],
  [
    "What if I am unhappy with the driver's service?",
    'Contact Driver Zone support and share your booking ID and complaint details.',
  ],
  [
    'What if the driver receives a traffic fine?',
    'Responsibility will be assessed based on the circumstances and applicable law. Please report the incident to Driver Zone.',
  ],
  [
    "Is Driver Zone responsible for my vehicle's personal belongings or damage?",
    'Customers should inspect their vehicles before and after the service. Liability will be handled according to applicable law and the agreed service terms.',
  ],
  [
    'How can I contact Driver Zone?',
    `Phone: ${SUPPORT_PHONE}
Website: www.driverzoneonline.com`,
  ],
];

const driver: Pair[] = [
  // A. Driver Registration
  [
    'How can I register as a Driver Zone driver?',
    'Download the driver application, complete your registration and submit the requested personal and professional information.',
  ],
  [
    'What documents are required?',
    `Generally, driver verification may require:
- Valid driving licence
- Identity proof
- Recent photograph
- Contact information
- Other documents requested by Driver Zone`,
  ],
  [
    'Is registration automatically approved?',
    'No. Registration and approval are separate processes. Your profile may require verification by the Driver Zone administration team.',
  ],
  [
    'Can I update my profile information?',
    'Contact the administration team or use the profile-editing facility if available.',
  ],
  [
    'Can I register if I have previous driving experience?',
    'Yes. Relevant driving experience and category-specific skills are considered during verification and assignment.',
  ],

  // B. Availability and Booking Requests
  [
    'How can I receive customer bookings?',
    "Keep your driver application active and maintain your availability status. Booking requests will be provided according to the app's assignment system.",
  ],
  [
    'Can I accept or reject a booking?',
    'Follow the options available in your driver application. Only accept a booking if you can fulfil the requested service.',
  ],
  [
    'What happens if I do not accept a booking?',
    'The booking may remain available for another driver or be reassigned according to the assignment system.',
  ],
  [
    'Can I accept multiple bookings at the same time?',
    'Do not accept overlapping bookings that you cannot fulfil. Keep your availability status accurate.',
  ],
  [
    'Can I choose my service category?',
    'Your driving skills and experience should be correctly recorded so that the administration team can assign suitable trips.',
  ],
  [
    'Can I receive hill-driving assignments?',
    'Hill assignments should be accepted only if you have the necessary experience and confidence for the requested route.',
  ],
  [
    'What should I do if I cannot attend an accepted booking?',
    'Inform Driver Zone administration immediately. Do not leave a confirmed booking unattended.',
  ],

  // C. During the Trip
  [
    'What should I do after accepting a booking?',
    'Review the pickup location, reporting time, customer information and trip requirements. Reach the pickup location on time.',
  ],
  [
    'Should I contact the customer before reaching?',
    'Yes. Coordinate with the customer when necessary and follow the contact instructions provided.',
  ],
  [
    'What should I do if the customer changes the destination?',
    'Inform the administration team and ensure any fare or trip changes are properly recorded.',
  ],
  [
    'What if the customer asks for additional hours?',
    "Inform the customer of applicable additional charges and follow Driver Zone's booking procedure.",
  ],
  [
    'What if the customer is not available at the pickup location?',
    'Try contacting the customer and immediately inform Driver Zone support.',
  ],
  [
    'What should I do if the vehicle develops a mechanical problem?',
    'Stop safely, inform the customer and contact Driver Zone administration for assistance.',
  ],
  [
    'Can I collect additional money directly from the customer?',
    'Only collect amounts authorised under the confirmed fare and payment terms. Do not demand unauthorised charges.',
  ],
  [
    'What should I do after completing a trip?',
    'Update the booking status to completed through the driver application, where available, and follow the payment and reporting procedure.',
  ],

  // D. Earnings and Driver Conduct
  [
    'How will I receive my earnings?',
    'Follow the payment and settlement process communicated by Driver Zone administration.',
  ],
  [
    'Can I negotiate fares directly with customers?',
    'No. Follow the applicable Driver Zone fare structure and authorised additional charges.',
  ],
  [
    'What behaviour is expected from drivers?',
    `Drivers are expected to:
- Be punctual and professional.
- Maintain polite communication.
- Follow traffic laws.
- Drive safely.
- Respect customer privacy.
- Keep their registration and licence information valid.
- Avoid unauthorised payments or personal arrangements.`,
  ],
  [
    'What happens if a customer complains about my service?',
    'The administration team may review the complaint, booking details and relevant information before taking appropriate action.',
  ],
  [
    'Can my driver account be suspended?',
    'Yes. Violations of company policies, misleading information, misconduct or serious service complaints may lead to review or suspension, subject to applicable procedures.',
  ],
  [
    'How can I contact Driver Zone administration?',
    `Phone: ${SUPPORT_PHONE}`,
  ],
];

/** Shown in both apps: these describe a trip both sides are on, so both read the same figure. */
const foodAndStay: Pair[] = [
  [
    'Are driver food expenses included in same-day trips?',
    `For same-day up-and-down trips, the customer must provide the following food allowance:
- City short-time package (after 6 hours): ₹150
- City full-day package: ₹150
- Out-of-city full-day package: ₹150
- Hill trips: ₹200

These are driver expenses, separate from the driver service charges.`,
  ],
  [
    'What are the food and accommodation charges for overnight trips?',
    `If the driver needs to stay overnight, the customer has two options:
- Arrange and provide food and accommodation directly.
- Pay the following allowances instead.

Plains:
- Breakfast: ₹100
- Lunch: ₹150
- Dinner: ₹150
- Overnight accommodation: ₹300

Hills:
- Breakfast: ₹100
- Lunch: ₹200
- Dinner: ₹200
- Overnight accommodation: ₹500

These are driver expenses, separate from the driver service charges.`,
  ],
  [
    'What if accommodation is not available?',
    'If suitable accommodation is available, the applicable lodging allowance is ₹300 for plains and ₹500 for hills. If suitable accommodation is not available, the customer must arrange and provide suitable accommodation for the driver.',
  ],
  [
    'Can the customer provide food and accommodation directly?',
    "Yes. Customers may directly arrange the driver's food and accommodation instead of paying the applicable food and lodging allowances. Please confirm the arrangement with Driver Zone before the trip.",
  ],
];

/** App and technical questions — both apps. */
const technical: Pair[] = [
  [
    'Where can I download the Driver Zone application?',
    'Download the official application from Google Play Store for Android or Apple App Store for iPhone.',
  ],
  [
    'Is the application free to download?',
    'The application is intended to be available for download without a download charge. Service charges apply when you hire a driver.',
  ],
  [
    'I am not receiving my OTP. What should I do?',
    'Check your mobile network, verify your phone number and request another OTP. If the problem continues, contact support.',
  ],
  [
    'I cannot log in. What should I do?',
    'Check your login details, internet connection and application version. Contact support if you still cannot access your account.',
  ],
  [
    'Why am I not receiving booking notifications?',
    'Check your notification permissions, internet connection and phone settings. Keep the application updated.',
  ],
  [
    'Why can I not find an available driver?',
    'Driver availability depends on your pickup location, booking time, service category and the number of available drivers.',
  ],
  [
    'My booking is showing pending. What should I do?',
    'A pending booking means assignment or confirmation may still be in progress. Contact support if it remains pending for an extended period.',
  ],
  [
    'The application is not opening. What should I do?',
    'Close and reopen the application, check your internet connection and update the app to the latest version. If the issue continues, contact support.',
  ],
  [
    'How can I update the application?',
    'Visit Google Play Store or Apple App Store and install any available update.',
  ],
  [
    'How can I report a technical problem?',
    `Contact Driver Zone support and share:
- Your registered mobile number.
- Booking ID, if applicable.
- Phone model.
- Application version.
- Screenshot or description of the issue.`,
  ],
  [
    'Is my personal information secure?',
    'Driver Zone should handle personal information according to its published Privacy Policy and applicable data-protection requirements.',
  ],
  [
    'How can I delete my account?',
    'Contact Driver Zone support or use the account-deletion option if provided in the application. Account deletion requests will be handled according to the published policy and applicable requirements.',
  ],
  [
    'Can I use the same account on another phone?',
    "Use the registered mobile number and the supported login process. Account security and simultaneous login restrictions depend on the application's configuration.",
  ],
  [
    'What should I do if I notice an incorrect booking?',
    'Contact support immediately with the booking ID and explain the incorrect information.',
  ],
  [
    'How can I give feedback about the application?',
    'You can share your suggestions, complaints and experience with Driver Zone through the support contact.',
  ],
  [
    'Where can I get Driver Zone updates and support?',
    `Driver Zone – Drive Safe, Travel Easy.

Phone: ${SUPPORT_PHONE}
Website: www.driverzoneonline.com
WhatsApp Channel: Driver Zone - Official
https://whatsapp.com/channel/0029Vb9nWQ5A89MdldM96z0e

For assistance with bookings, driver registration, payments or technical issues, contact our support team.`,
  ],
];

export const FAQ_SEED: FaqSeedEntry[] = [
  ...entries('CUSTOMER', customer),
  ...entries('DRIVER', driver),
  ...entries('ALL', foodAndStay),
  ...entries('ALL', technical),
];
