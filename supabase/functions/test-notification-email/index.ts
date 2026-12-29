import {testEmail} from "./pilot.mjs";
Deno.serve((request:Request)=>testEmail(request,Deno.env));
