import { Action }  from '@itrocks/action'
import { Request } from '@itrocks/action-request'
import { v4 }      from 'uuid'

export class Confirm<T extends object = object> extends Action<T>
{

	confirmed(request: Request<T>): Request<T> | undefined
	{
		const data    = request.request.data
		const session = request.request.session
		const token   = data.confirm
		if (typeof token !== 'string' || !session.confirm || !Object.hasOwn(session.confirm, token)) return

		const saved = session.confirm[token]
		delete session.confirm[token]
		// File-backed sessions restore plain objects, so recover both request prototypes.
		return Object.assign(Object.create(Object.getPrototypeOf(request)), saved, {
			request: Object.assign(Object.create(Object.getPrototypeOf(request.request)), saved.request, {
				raw: request.request.raw,
				session
			})
		})
	}

	generateConfirmHash(request: Request<T>)
	{
		const hash            = v4()
		const session         = request.request.session
		session.confirm     ??= {}
		const requestClone    = Object.assign(Object.create(Object.getPrototypeOf(request)), request)
		requestClone.request  = Object.assign(Object.create(Object.getPrototypeOf(request.request)), request.request)
		delete requestClone.request.raw
		delete requestClone.request.session
		session.confirm[hash] = requestClone
		return hash
	}

	html(
		request: Request<T>,
		message: string,
		action = request.action,
		target = JSON.parse(request.request.headers['xhr-info'] ?? '{}').target
	)
	{
		return this.htmlTemplateResponse(
			{
				action,
				hash:    this.generateConfirmHash(request),
				message: message.replace('\n', '<br>\n\t\t\t'),
				path:    request.request.path,
				target,
				type:    request.type
			},
			request,
			__dirname + '/confirm.html'
		)
	}

}
