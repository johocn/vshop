import { getGraphQLClient, PAYMENT_REQUEST_TIMEOUT_MS, requestTimeoutSignal } from '../client';
import { ORDER_FRAGMENT } from '../fragments';

export async function setOrderShippingAddress(input: any) {
    const client = getGraphQLClient();
    // CreateAddressInput 无 id 字段；选中已有地址时调用方会带 id，必须剥离，
    // 否则 GraphQL 校验直接失败 → 有默认地址时提交订单必报错
    const { id: _ignored, ...rest } = input || {};
    const mutation = `${ORDER_FRAGMENT}
        mutation SetAddr($input: CreateAddressInput!) { setOrderShippingAddress(input: $input) { ... on Order { ...OrderDetail } ... on ErrorResult { errorCode message } } }`;
    return client.request(mutation, { input: rest });
}

export async function setOrderShippingMethod(shippingMethodId: string[]) {
    const client = getGraphQLClient();
    const mutation = `${ORDER_FRAGMENT}
        mutation SetShip($shippingMethodId: [ID!]!) { setOrderShippingMethod(shippingMethodId: $shippingMethodId) { ... on Order { ...OrderDetail } ... on ErrorResult { errorCode message } } }`;
    return client.request(mutation, { shippingMethodId });
}

export async function transitionOrderToState(state: string) {
    const client = getGraphQLClient();
    return client.request(`${ORDER_FRAGMENT}
        mutation Transition($state: String!) { transitionOrderToState(state: $state) { ... on Order { ...OrderDetail } ... on ErrorResult { errorCode message } } }`, { state });
}

export async function addPaymentToOrder(method: string, metadata?: Record<string, any>) {
    const client = getGraphQLClient();
    // 支付链路单独放宽到 20s：options 形式传 signal，graphql-request 会透传为 fetch 的 signal
    return client.request({
        document: `${ORDER_FRAGMENT}
        mutation Pay($input: PaymentInput!) { addPaymentToOrder(input: $input) { ... on Order { ...OrderDetail } ... on ErrorResult { errorCode message } } }`,
        variables: { input: { method, metadata: metadata || {} } },
        signal: requestTimeoutSignal(PAYMENT_REQUEST_TIMEOUT_MS),
    } as any);
}

export async function setCustomerForOrder(input: any) {
    const client = getGraphQLClient();
    return client.request(`${ORDER_FRAGMENT}
        mutation SetCustomer($input: CreateCustomerInput!) { setCustomerForOrder(input: $input) { ... on Order { ...OrderDetail } ... on ErrorResult { errorCode message } } }`, { input });
}

export async function setOrderPickupLocation(pickupLocationId: string, pickupType: string) {
    const client = getGraphQLClient();
    // setOrderPickupLocation 返回 Order!（非 union），不能使用 inline fragments
    const mutation = `${ORDER_FRAGMENT}
        mutation SetPickup($pickupLocationId: ID!, $pickupType: String!) {
            setOrderPickupLocation(pickupLocationId: $pickupLocationId, pickupType: $pickupType) {
                ...OrderDetail
            }
        }`;
    return client.request(mutation, { pickupLocationId, pickupType });
}

/** 写入订单自定义字段（服务类商品预约到店日期/时间等） */
export async function setOrderCustomFields(customFields: Record<string, any>) {
    const client = getGraphQLClient();
    const mutation = `${ORDER_FRAGMENT}
        mutation SetOrderCustomFields($input: UpdateOrderInput!) {
            setOrderCustomFields(input: $input) {
                ... on Order { ...OrderDetail }
                ... on ErrorResult { errorCode message }
            }
        }`;
    return client.request(mutation, { input: { customFields } });
}