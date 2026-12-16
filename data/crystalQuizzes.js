// Crystal Springs CTS quizzes. Server-side only: the answers never go to the browser.
// Stages and levels: quiz id 1-5 = Level 1 (stages 1-5), 6-10 = Level 2, and so on.
// A level opens on a Monday (Brisbane), a week after the one before; all its stages open together.
// `launch` only needs to be the Monday of the quiz's level (Level 1 = the first quiz's Monday).
// `correct` is the index (0-based) of the right option.
module.exports = [
  {
    "id": 1, "intro": "intro-1.mp4",
    "launch": "2026-12-14",
    "video": "ep1.mp4",
    "videoSeconds": 70,
    "scenario": "An Extraordinary General Meeting (EGM) has been duly called for Palister Court CTS 54930 (regulated under the Body Corporate and Community Management (Standard Module) Regulation 2020 (Qld)). The agenda contains two ordinary resolutions:\n1. To remove an existing voting member from the committee (for a reason other than a Code of Conduct breach).\n2. To elect/appoint a nominated lot owner as the replacement committee member.\nPrior to the meeting, the incoming nominee secures enough valid votes to carry both motions. However, when the EGM is officially opened, the body corporate roll confirms that the incoming nominee is unfinancial, having failed to pay their quarterly body corporate contribution (levy) by the due date.",
    "questions": [
      {
        "q": "Under the Body Corporate and Community Management (Standard Module) Regulation 2020, what is the legal status of the incoming nominee’s candidacy when the EGM opens and they owe unpaid quarterly levies?",
        "options": [
          "They remain eligible to be elected, provided they sign a statutory undertaking to pay the arrears within 7 days of the meeting.",
          "They are eligible to hold the position, but their committee voting rights are suspended until the arrears are cleared.",
          "They are ineligible to be chosen as a voting member of the committee because they owe a body corporate debt at the time the committee is chosen.",
          "Their eligibility depends on whether the unpaid levies exceed 30 days overdue.",
          "They remain eligible as long as the majority of lot owners at the EGM pass a procedural motion waiving the debt restriction."
        ],
        "correct": 2
      },
      {
        "q": "Assuming the incoming nominee does not clear their levy debt before the motions are decided, what is the procedural outcome for the two motions on the EGM agenda?",
        "options": [
          "Both motions are automatically ruled out of order by the Chairperson because they are legally linked.",
          "Both motions proceed to a vote, and if carried, the nominee takes office immediately with a 14-day grace period to pay.",
          "The EGM must be adjourned for 21 days so the nominee can rectify their financial status.",
          "The motion to appoint the nominee passes, and the runner-up from the previous AGM automatically takes the position instead.",
          "The motion to remove the existing committee member can still be validly passed by ordinary resolution, while the nominee is ineligible to be appointed to the resulting vacancy."
        ],
        "correct": 4
      },
      {
        "q": "Because the incoming nominee is unfinancial at the time of the EGM, how does this affect their own personal right to participate and vote on the removal motion?",
        "options": [
          "They may attend the EGM, but they are prohibited from voting on the removal motion and on choosing a committee member.",
          "They are barred from entering the meeting room or participating in any discussion.",
          "They may attend the EGM, speak on the motions, and cast a valid vote on the removal motion since it is an ordinary resolution.",
          "They lose their right to vote personally, but they can still submit a valid voting paper if it was posted before the levy due date.",
          "They can vote on the removal motion only if they hold a valid proxy from a financial lot owner."
        ],
        "correct": 0
      },
      {
        "q": "If the nominee realizes their quarterly levy is unpaid just after the EGM opens, how can they restore their eligibility to be elected before the vote takes place?",
        "options": [
          "They cannot restore eligibility; financial status is strictly locked at the close of nominations prior to the EGM notice being issued.",
          "They can lodge a formal dispute with the Body Corporate Manager, which temporarily suspends the debt for the duration of the meeting.",
          "They can transfer their nomination to their spouse, who remains eligible regardless of the lot’s levy arrears.",
          "They must pay the full body corporate debt (including any accrued penalty interest or recovery costs) in cleared funds before the committee member is chosen.",
          "Paying 50% of the overdue levy at the meeting is sufficient to restore good financial standing under the Standard Module."
        ],
        "correct": 3
      },
      {
        "q": "If the removal motion passes and the unfinancial nominee is ruled ineligible, leaving a vacant position on the committee (which still maintains a quorum), how is that vacancy filled under the Standard Module?",
        "options": [
          "The Body Corporate Manager automatically assumes the vacant committee seat until the next AGM.",
          "The remaining committee members may appoint an eligible person to fill the casual vacancy until the next AGM, or call a general meeting to elect someone.",
          "The body corporate must immediately call another EGM within 28 days to elect a financial owner.",
          "The removed committee member is automatically reinstated until an eligible replacement is found.",
          "The seat must remain empty until the next Annual General Meeting, as casual vacancies cannot be filled mid-year."
        ],
        "correct": 1
      }
    ]
  },
  {
    "id": 2, "intro": "intro-2.mp4",
    "launch": "2026-12-14",
    "video": "ep2.mp4",
    "videoSeconds": 73,
    "scenario": "The caretaking agreement says the pool must be cleaned, skimmed and vacuumed weekly. The caretaker’s log shows a clean on Thursday 1 October. The pool was filthy all weekend, so on Monday 5 October the committee secretary told the manager to instruct daily cleaning from tomorrow. There’s no variation or committee resolution changing the duty.",
    "questions": [
      {
        "q": "Based on the log, is the caretaker in breach of the weekly cleaning duty?",
        "options": [
          "Yes, the pool was filthy so the duty wasn’t met",
          "Yes, the pool must be cleaned after every weekend",
          "No, only 4 days have passed since the last weekly clean",
          "Can’t tell without a committee resolution"
        ],
        "correct": 2
      },
      {
        "q": "Can the committee have the manager instruct daily cleaning from tomorrow?",
        "options": [
          "No, changing the frequency needs a proper variation of the agreement",
          "Yes, the committee can direct any extra cleaning it wants",
          "Yes, if the secretary puts it in writing",
          "Yes, but only for the next week"
        ],
        "correct": 0
      },
      {
        "q": "What’s the best response to the filthy pool complaint?",
        "options": [
          "Issue the caretaker a breach notice",
          "Deduct the cost of an extra clean from the caretaker’s fee",
          "Do nothing, because the weekly duty was met",
          "No breach on frequency, so raise the condition with the caretaker and check the cleanliness standard in the agreement"
        ],
        "correct": 3
      },
      {
        "q": "If the committee wants the pool cleaned more often, what’s the right path?",
        "options": [
          "Tell the caretaker to start and sort out payment later",
          "Negotiate a variation the caretaker agrees to, properly approved",
          "Hire a pool cleaner without telling the caretaker",
          "Wait until the next AGM"
        ],
        "correct": 1
      },
      {
        "q": "What should the manager avoid doing?",
        "options": [
          "Instructing daily cleaning as if the committee alone had the power to change the agreement",
          "Checking the caretaker’s log",
          "Raising the condition of the pool with the caretaker",
          "Telling the secretary the weekly duty was met"
        ],
        "correct": 0
      }
    ]
  },
  {
    "id": 3, "intro": "intro-3.mp4",
    "launch": "2026-12-14",
    "video": "ep3.mp4",
    "videoSeconds": 70,
    "scenario": "Upper East Side Residences CTS 34587 is a 20-lot scheme under the Standard Module, with equal lot entitlements. Its financial year ends on 30 June. On Monday 8 September the committee gives notice of its annual general meeting. Two lot owners have levies that are overdue and still unpaid. The agenda has two motions: build a new BBQ pergola on the common property for $50,000, and sell a small strip of common property to the neighbour.",
    "questions": [
      {
        "q": "Which date is a valid date for the AGM?",
        "options": [
          "Monday 22 September",
          "Monday 15 September",
          "Monday 29 September",
          "Monday 6 October"
        ],
        "correct": 2
      },
      {
        "q": "What kind of resolution is needed to approve the $50,000 pergola?",
        "options": [
          "Special resolution",
          "Ordinary resolution",
          "Resolution without dissent",
          "A decision by the committee alone"
        ],
        "correct": 0
      },
      {
        "q": "The two owners with overdue levies still haven’t paid. Can they vote on the pergola motion?",
        "options": [
          "Yes, every lot gets one vote",
          "Yes, but only by proxy",
          "Yes, if the committee agrees",
          "No, a lot with a debt can’t vote on this kind of motion"
        ],
        "correct": 3
      },
      {
        "q": "On the pergola motion, 11 financial owners vote for, 5 vote against and 2 abstain. Does it pass?",
        "options": [
          "No, 11 of 20 lots is less than two-thirds of all the lots",
          "Yes, at least two-thirds of the votes cast are in favour, and the votes against are no more than 25% of the lots",
          "No, abstentions count as votes against",
          "No, a special resolution needs every lot to agree"
        ],
        "correct": 1
      },
      {
        "q": "The two owners with overdue levies want to vote on selling the strip of common property, which needs a resolution without dissent. Can they?",
        "options": [
          "No, they can never vote while they owe a debt",
          "No, unless the committee allows it",
          "Yes, an owner who owes a debt can vote on a motion needing a resolution without dissent",
          "Yes, but their vote counts as half"
        ],
        "correct": 2
      }
    ]
  },
  {
    "id": 4, "intro": "intro-4.mp4",
    "launch": "2026-12-14",
    "video": "ep4.mp4",
    "videoSeconds": 53,
    "scenario": "Palm Court (Townsville) is a 24-lot residential scheme under the Standard Module. Its Community Management Statement (CMS) is standard and gives no one exclusive use of the exterior walls. The committee can spend up to $200 per lot on a single item without a general meeting. Sam, the owner of Lot 5, wants to mount a $2,400 split-system air conditioner condenser on the common-property exterior wall outside his balcony, with no structural changes. Later that summer, a storm slips a common-property roof tile above his balcony and rain drips onto the floor. A licensed roofer quotes $650 to reseat it. In October, the committee also wants to repaint the peeling front entry gate for $5,500 from the administrative fund. A few months on, another owner complains that Sam’s new condenser vibrates loudly at night. Sam says it is quiet and complies with all the rules.",
    "questions": [
      {
        "q": "What approval does Sam need before he installs the condenser on the common-property wall?",
        "options": [
          "Local council building certification only",
          "Written consent from the immediate neighbouring lot only",
          "Body corporate approval",
          "Approval from the building insurer only",
          "No approval is needed because the unit costs under $3,000"
        ],
        "correct": 2
      },
      {
        "q": "How is reseating the slipped $650 roof tile best classified?",
        "options": [
          "Routine maintenance",
          "A major capital improvement",
          "A voluntary lot-owner upgrade",
          "An exclusive-use alteration",
          "A sinking-fund structural redevelopment"
        ],
        "correct": 0
      },
      {
        "q": "The $5,500 gate repaint is more than the committee’s spending limit for one item. What must the committee do?",
        "options": [
          "Split the invoice into three separate payments",
          "Borrow the difference from the sinking fund without notice",
          "Wait until the following financial year to pay the painter",
          "Seek general meeting approval",
          "Charge each lot owner a direct cash levy at the gate"
        ],
        "correct": 3
      },
      {
        "q": "Which type of rule usually deals with excessive noise from a lot or fixture?",
        "options": [
          "A sinking-fund budget schedule",
          "A nuisance by-law",
          "A lot entitlement schedule",
          "A building management statement",
          "A proxy voting instrument"
        ],
        "correct": 1
      },
      {
        "q": "Informal chats have not settled it. Which Queensland office provides conciliation and adjudication for body corporate disputes?",
        "options": [
          "Queensland Treasury Corporation",
          "Department of Transport and Main Roads",
          "Residential Tenancies Authority (RTA)",
          "Queensland Building and Construction Commission (QBCC)",
          "Office of the Commissioner for BCCM"
        ],
        "correct": 4
      }
    ]
  },
  {
    "id": 5, "intro": "intro-5.mp4",
    "launch": "2026-12-14",
    "video": "ep5.mp4",
    "videoSeconds": 69,
    "scenario": "The Salty Pelican is an 18-lot beachfront scheme in Surfers Paradise (Standard Module). Lot 9 hosts acoustic music on its courtyard patio until 11:30 PM on weekends, while Lot 14's tenant smokes cigarettes on the balcony directly above. Both lots complain about the other's noise and smoke drift.",
    "questions": [
      {
        "q": "Under the BCCM Act, when does noise or smoke from a lot become an unlawful nuisance?",
        "options": [
          "When it damages common property",
          "When it happens more than three times a month",
          "When it substantially and unreasonably interferes with enjoyment",
          "When two committee members witness it",
          "When it breaks a police decibel limit"
        ],
        "correct": 2
      },
      {
        "q": "The committee wants to pass a new by-law banning smoking on private balconies. What key limit applies under the BCCM Act?",
        "options": [
          "It cannot conflict with the Act or other laws",
          "It requires 100% unanimous owner consent",
          "It can only apply to common property",
          "It expires after 12 months",
          "It requires local council health approval"
        ],
        "correct": 0
      },
      {
        "q": "Before any new by-law passes, Lot 9 keeps playing late-night music against an existing nuisance by-law. What is the committee's immediate formal step?",
        "options": [
          "Disconnect Lot 9's power",
          "Add a $500 fine to Lot 9's levy notice",
          "Suspend Lot 9's voting rights",
          "Issue a formal contravention notice",
          "Apply to the Supreme Court for eviction"
        ],
        "correct": 3
      },
      {
        "q": "Lot 14's owner claims they aren't responsible because their tenant is the one smoking on the balcony. Who is legally required to comply with body corporate by-laws?",
        "options": [
          "The property manager only",
          "Both the lot owner and the tenant",
          "The building caretaker alone",
          "Only the lot owner (tenants are exempt)",
          "The Residential Tenancies Authority (RTA)"
        ],
        "correct": 1
      },
      {
        "q": "Informal talks fail, and Lot 14 wants to lodge an adjudication application with the Commissioner for BCCM. What must they normally attempt first?",
        "options": [
          "Pay a QCAT security bond",
          "Get a petition signed by 50% of owners",
          "Wait six months from the first complaint",
          "Hire a licensed acoustic engineer",
          "Attempt conciliation or self-resolution first"
        ],
        "correct": 4
      }
    ]
  }
];
