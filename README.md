# FreshDrop Laundry

Laundry service prototype for pickup scheduling and garment care tracking in Tirupati.

The project models a laundry order from doorstep pickup through garment care and return. The design includes service pricing, eight tracking stages and an operations view.

## Development

Start with [src](src/) for the interface, [server.ts](server.ts) for the development entry point and [server](server/) for server code. Review [.env.example](.env.example) before enabling integrations.

Use fictional addresses and test orders. To review the flow, compare the status shown to the customer with the operations view at each step. Avoid dispatching a real pickup during testing.

## Run locally

Install Node.js and npm, then run the following commands in a terminal.

```sh
git clone https://github.com/valasanikhil99/lokesh.git
cd lokesh
npm install
npm run dev
```

Open the local URL printed in your terminal. Run `npm run build` to build the frontend and `npm run preview` to inspect the build.

Run `npm run lint` for a TypeScript check.
