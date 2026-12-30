# Two desks, two holds

This fictional exercise has two independent processes. A damaged seal sends a new parcel to intake hold. Every return goes to return hold. Neither hold transfers a parcel to the other desk.

## Desk card

~~~mermaid
flowchart LR
  accTitle: Two separate parcel checks
  accDescr: Intake accepts intact parcels and holds others. Returns always tags and holds.
  subgraph Intake["Parcel intake"]
    arr["Parcel arrives"] --> seal["Check seal"] --> ok{"Seal intact?"}
    ok -->|Yes| pass["Accept"]
    ok -->|No| stop["Hold"]
  end
  subgraph Returns["Return screening"]
    ret["Return arrives"] --> tag["Tag for review"]
    tag --> wait["Hold"]
  end
~~~

## Message at the returns desk

This shows one communication, not the entire process.

~~~mermaid
zenuml
  title Return notification
  Clerk -> Desk: recordReturn()
  Desk -> Clerk: return holdNotice
~~~

## Author's routing note

~~~mermaid
---
title: Intake exception
config:
  flowchart:
    curve: stepBefore
---
flowchart LR
  ok{"Seal intact?"} -->|No| stop["Hold"]
~~~

## Imported detail

This fourth block intentionally requires a BPMN plugin. It preserves the importer output, including its missing process boundaries. The two groups above come from the original XML, not from the imported text.

~~~mermaid
bpmn-beta
start arr "Parcel arrives"
task:user seal "Check seal"
xor ok "Seal intact?"
end pass "Accept"
end stop "Hold"
start ret "Return arrives"
task:user tag "Tag for review"
end wait "Hold"
arr --> seal
seal --> ok
ok --> pass: "Yes"
ok --> stop: "No"
ret --> tag
tag --> wait
~~~

## Text fallback

| Process | Trigger | Step | Result |
| --- | --- | --- | --- |
| Parcel intake | New parcel | Check seal | Yes: accept (`pass`). No: hold at intake (`stop`). |
| Return screening | Return | Tag for review | Hold at returns (`wait`). |

The IDs identify different outcomes even when their labels match. The diagram does not specify who can release a hold or how long a parcel waits.
