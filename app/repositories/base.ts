import http from "@utils/api/https";

export default class Base<Create, Update> {
  http = async <T>(url: string, type: string, variables: T | null = null, options: Update | null = null) => {
    return (http as any)[type](url, variables, options);
  }

  all = async (url: string) => {
    return this.http(url, 'get');
  }

  find = async (url: string) => {
    return this.http(url, 'get');
  }

  create = async (url: string, variables: Create) => {
    return this.http<Create>(url, 'post', variables);
  }

  update = async (url: string, variables: Update) => {
    return this.http<Update>(url, 'patch', variables);
  }

  delete = async (url: string) => {
    return this.http(url, 'delete');
  }
}